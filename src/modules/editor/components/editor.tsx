"use client";

// Client boundary for the reusable rich-text editor module.

import { LexicalComposer } from "@lexical/react/LexicalComposer";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { OnChangePlugin } from "@lexical/react/LexicalOnChangePlugin";
import { ListPlugin } from "@lexical/react/LexicalListPlugin";
import { LinkPlugin } from "@lexical/react/LexicalLinkPlugin";
import { MarkdownShortcutPlugin } from "@lexical/react/LexicalMarkdownShortcutPlugin";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";

import { TRANSFORMERS } from "@lexical/markdown";

import { $generateHtmlFromNodes } from "@lexical/html";

import { HeadingNode, QuoteNode } from "@lexical/rich-text";
import { ListNode, ListItemNode } from "@lexical/list";
import { LinkNode, AutoLinkNode } from "@lexical/link";
import { CodeNode } from "@lexical/code";

import Toolbar from "./toolbar";
import { $getRoot, type EditorState, type LexicalEditor } from "lexical";
import { useMemo } from "react";
import { ImageNode } from "./image-node";

/**
 * Propriétés du composant CustomLexicalEditor.
 *
 * @typedef {Object} LexicalEditorProps
 * @property {string} [initialContent] - État sérialisé initial de l'éditeur Lexical au format JSON
 * @property {(json: string) => void} [onChangeJSON] - Callback appelé à chaque modification avec le contenu au format JSON
 * @property {(html: string) => void} [onChangeHTML] - Callback appelé à chaque modification avec le contenu au format HTML
 * @property {(text: string) => void} [onChangeText] - Callback appelé à chaque modification avec le contenu en texte brut
 * @property {string} [placeholder] - Texte de placeholder affiché quand l'éditeur est vide
 */
export type LexicalEditorProps = {
  initialContent?: string; // Lexical serialized state object
  onChangeJSON?: (json: string) => void; // callback à chaque modif
  onChangeHTML?: (html: string) => void; // callback à chaque modif
  onChangeText?: (text: string) => void; // callback à chaque modif
  placeholder?: string;
  storageEnabled?: boolean;
};

/**
 * Configuration du thème pour l'éditeur Lexical.
 * Définit les classes CSS Tailwind appliquées aux différents éléments de l'éditeur.
 *
 * @constant
 * @type {Object}
 */
const theme = {
  paragraph: "mb-3",
  quote: "border-l-4 pl-3 italic text-gray-700",
  heading: {
    h1: "text-3xl font-semibold mb-3",
    h2: "text-2xl font-semibold mb-3",
    h3: "text-xl font-semibold mb-2"
  },
  list: {
    ul: "list-disc pl-6 mb-3",
    ol: "list-decimal pl-6 mb-3",
    listitem: "mb-1"
  },
  code: "font-mono text-sm bg-gray-100 rounded p-2 block mb-3 overflow-x-auto",
  text: {
    bold: "font-semibold",
    italic: "italic",
    underline: "underline",
    strikethrough: "line-through",
    code: "font-mono bg-gray-100 rounded px-1"
  },
  link: "text-blue-600 underline underline-offset-2"
  // Ajoute d'autres classes si besoin
};

/**
 * Gestionnaire d'erreurs pour l'éditeur Lexical.
 * Log les erreurs dans la console.
 *
 * @param {Error} error - L'erreur capturée
 */
function onError(error: Error) {
  console.error(error);
}

/**
 * Composant éditeur de texte riche basé sur Lexical.
 * Prend en charge le formatage de texte, les listes, les liens, les citations, et le code.
 * Supporte les raccourcis Markdown et fournit des callbacks pour récupérer le contenu
 * en différents formats (JSON, HTML, texte brut).
 *
 * @param {LexicalEditorProps} props - Les propriétés du composant
 * @returns {JSX.Element} Le composant éditeur
 *
 * @example
 * ```tsx
 * <CustomLexicalEditor
 *   initialContent={savedContent}
 *   onChangeJSON={(json) => console.log('JSON:', json)}
 *   onChangeHTML={(html) => console.log('HTML:', html)}
 *   onChangeText={(text) => console.log('Text:', text)}
 *   placeholder="Commencez à écrire..."
 * />
 * ```
 */
export default function CustomLexicalEditor({
  initialContent = '{"root":{"children":[{"children":[],"direction":null,"format":"","indent":0,"type":"paragraph","version":1}],"direction":null,"format":"","indent":0,"type":"root","version":1}}',
  onChangeJSON,
  onChangeHTML,
  onChangeText,
  placeholder = "Écris ton contenu…",
  storageEnabled = false
}: LexicalEditorProps) {
  const initialConfig = useMemo(
    () => ({
      namespace: "racoon-editor",
      theme,
      onError,
      editable: true,
      nodes: [
        HeadingNode,
        QuoteNode,
        ListNode,
        ListItemNode,
        LinkNode,
        AutoLinkNode,
        CodeNode,
        ImageNode
      ],
      editorState: (editor: LexicalEditor) => {
        if (initialContent) {
          const state = editor.parseEditorState(initialContent);
          editor.setEditorState(state);
        }
      }
    }),
    [initialContent]
  );

  /**
   * Gestionnaire de changement de contenu de l'éditeur.
   * Génère et propage le contenu dans les trois formats : HTML, texte brut, et JSON.
   *
   * @param {EditorState} editorState - L'état actuel de l'éditeur
   * @param {LexicalEditor} editor - L'instance de l'éditeur Lexical
   */
  const handleChange = (editorState: EditorState, editor: LexicalEditor) => {
    editor.update(() => {
      const html = $generateHtmlFromNodes(editor);
      onChangeHTML?.(html);
      const text = editorState.read(() => $getRoot().getTextContent());
      onChangeText?.(text);
    });
    onChangeJSON?.(JSON.stringify(editorState.toJSON()));
  };

  return (
    <div className="rounded border">
      <LexicalComposer initialConfig={initialConfig}>
        <Toolbar storageEnabled={storageEnabled} />
        <div className="relative p-3">
          <RichTextPlugin
            contentEditable={
              <ContentEditable className="prose min-h-55 max-w-none outline-none" />
            }
            placeholder={
              <div className="pointer-events-none absolute inset-0 overflow-hidden p-3 text-gray-400 select-none">
                {placeholder}
              </div>
            }
            ErrorBoundary={LexicalErrorBoundary}
          />
          <HistoryPlugin />
          <ListPlugin />
          <LinkPlugin />
          <MarkdownShortcutPlugin transformers={TRANSFORMERS} />
          <OnChangePlugin onChange={handleChange} />
        </div>
      </LexicalComposer>
    </div>
  );
}
