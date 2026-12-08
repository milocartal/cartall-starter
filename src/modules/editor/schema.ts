import { z } from "zod";

const allowedNodeTypes = new Set([
  "root",
  "paragraph",
  "text",
  "heading",
  "quote",
  "list",
  "listitem",
  "link",
  "autolink",
  "code",
  "linebreak",
  "tab",
  "image"
]);

type SerializedNode = Record<string, unknown> & {
  type: string;
  children?: SerializedNode[];
};

export type ParsedEditorContent = {
  state: Record<string, unknown>;
  html: string;
  text: string;
  imageFileIds: string[];
};

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function safeLink(value: unknown) {
  if (typeof value !== "string" || value.length > 2048) return null;
  if (value.startsWith("/")) return value;
  try {
    const url = new URL(value);
    return ["http:", "https:", "mailto:"].includes(url.protocol) ? value : null;
  } catch {
    return null;
  }
}

function children(node: SerializedNode) {
  return Array.isArray(node.children) ? node.children : [];
}

function renderText(node: SerializedNode) {
  let output = escapeHtml(typeof node.text === "string" ? node.text : "");
  const format = typeof node.format === "number" ? node.format : 0;
  if (format & 16) output = `<code>${output}</code>`;
  if (format & 1) output = `<strong>${output}</strong>`;
  if (format & 2) output = `<em>${output}</em>`;
  if (format & 4) output = `<s>${output}</s>`;
  if (format & 8) output = `<u>${output}</u>`;
  return output;
}

function renderNode(node: SerializedNode): string {
  const content = children(node).map(renderNode).join("");
  switch (node.type) {
    case "root":
      return content;
    case "paragraph":
      return `<p>${content}</p>`;
    case "text":
      return renderText(node);
    case "heading": {
      const tag = ["h1", "h2", "h3", "h4", "h5", "h6"].includes(
        String(node.tag)
      )
        ? String(node.tag)
        : "h2";
      return `<${tag}>${content}</${tag}>`;
    }
    case "quote":
      return `<blockquote>${content}</blockquote>`;
    case "code":
      return `<pre><code>${content}</code></pre>`;
    case "list": {
      const tag = node.listType === "number" ? "ol" : "ul";
      return `<${tag}>${content}</${tag}>`;
    }
    case "listitem":
      return `<li>${content}</li>`;
    case "link":
    case "autolink": {
      const url = safeLink(node.url);
      return url
        ? `<a href="${escapeHtml(url)}" rel="noopener noreferrer nofollow">${content}</a>`
        : content;
    }
    case "linebreak":
      return "<br>";
    case "tab":
      return "&emsp;";
    case "image": {
      const fileId = String(node.fileId);
      const altText = typeof node.altText === "string" ? node.altText : "";
      return `<img src="/api/files/${encodeURIComponent(fileId)}" alt="${escapeHtml(altText)}">`;
    }
    default:
      return "";
  }
}

function textNode(node: SerializedNode): string {
  if (node.type === "text")
    return typeof node.text === "string" ? node.text : "";
  if (node.type === "linebreak") return "\n";
  if (node.type === "image")
    return typeof node.altText === "string" ? node.altText : "";
  const content = children(node).map(textNode).join("");
  return ["paragraph", "heading", "quote", "code", "listitem"].includes(
    node.type
  )
    ? `${content}\n`
    : content;
}

export function parseEditorContent(value: string): ParsedEditorContent {
  if (value.length > 200_000)
    throw new Error("Le contenu est trop volumineux.");
  const parsed: unknown = JSON.parse(value);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("L’état Lexical doit être un objet.");
  }
  const state = parsed as Record<string, unknown>;
  const root = state.root;
  if (!root || typeof root !== "object" || Array.isArray(root)) {
    throw new Error("La racine Lexical est absente.");
  }

  let nodeCount = 0;
  let textLength = 0;
  const imageFileIds = new Set<string>();

  function visit(
    value: unknown,
    depth: number,
    rootNode = false
  ): SerializedNode {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error("Un nœud Lexical est invalide.");
    }
    if (depth > 20)
      throw new Error("Le contenu est trop profondément imbriqué.");
    if (++nodeCount > 5_000)
      throw new Error("Le contenu contient trop de nœuds.");
    const node = value as SerializedNode;
    if (typeof node.type !== "string" || !allowedNodeTypes.has(node.type)) {
      throw new Error(`Type de nœud Lexical interdit : ${String(node.type)}.`);
    }
    if (rootNode && node.type !== "root") {
      throw new Error("Le premier nœud doit être la racine Lexical.");
    }
    if (!rootNode && node.type === "root") {
      throw new Error("Une racine Lexical ne peut pas être imbriquée.");
    }
    if (node.type === "text") {
      if (typeof node.text !== "string")
        throw new Error("Nœud texte invalide.");
      textLength += node.text.length;
      if (textLength > 10_000)
        throw new Error("Le texte dépasse 10 000 caractères.");
    }
    if (node.type === "image") {
      if (
        typeof node.fileId !== "string" ||
        node.fileId.length < 1 ||
        node.fileId.length > 200 ||
        (node.altText !== undefined &&
          (typeof node.altText !== "string" || node.altText.length > 300))
      ) {
        throw new Error("Nœud image invalide.");
      }
      imageFileIds.add(node.fileId);
    }
    if (node.type === "link" || node.type === "autolink") {
      if (!safeLink(node.url)) throw new Error("URL de lien interdite.");
    }
    if (node.children !== undefined) {
      if (!Array.isArray(node.children))
        throw new Error("Enfants Lexical invalides.");
      node.children = node.children.map((child) => visit(child, depth + 1));
    }
    return node;
  }

  const validatedRoot = visit(root, 0, true);
  const canonicalState = { ...state, root: validatedRoot };
  const text = textNode(validatedRoot).trim();
  if (!text && imageFileIds.size === 0) {
    throw new Error("Le contenu de l’article est vide.");
  }
  return {
    state: canonicalState,
    html: renderNode(validatedRoot),
    text,
    imageFileIds: [...imageFileIds]
  };
}

export const lexicalJsonSchema = z
  .string()
  .min(1, "Le contenu est requis.")
  .max(200_000)
  .superRefine((value, context) => {
    try {
      parseEditorContent(value);
    } catch (error) {
      context.addIssue({
        code: "custom",
        message:
          error instanceof Error ? error.message : "Contenu Lexical invalide."
      });
    }
  });
