import { describe, expect, it } from "vitest";
import { parseEditorContent } from "@/modules/editor/schema";

function state(children: unknown[]) {
  return JSON.stringify({
    root: { type: "root", version: 1, children }
  });
}

describe("canonical Lexical content", () => {
  it("derives safe HTML, text and article image references from JSON", () => {
    const content = parseEditorContent(
      state([
        {
          type: "paragraph",
          version: 1,
          children: [
            { type: "text", version: 1, text: "Bonjour <Cart’All>", format: 1 }
          ]
        },
        {
          type: "image",
          version: 1,
          fileId: "image-id",
          altText: "Une image"
        }
      ])
    );

    expect(content.text).toContain("Bonjour <Cart’All>");
    expect(content.html).toContain("<strong>Bonjour &lt;Cart’All&gt;</strong>");
    expect(content.html).toContain("/api/files/image-id");
    expect(content.imageFileIds).toEqual(["image-id"]);
  });

  it("rejects unknown nodes and unsafe link protocols", () => {
    expect(() =>
      parseEditorContent(state([{ type: "script", version: 1 }]))
    ).toThrow(/interdit/);
    expect(() =>
      parseEditorContent(
        state([
          {
            type: "link",
            version: 1,
            url: "javascript:alert(1)",
            children: [{ type: "text", version: 1, text: "danger" }]
          }
        ])
      )
    ).toThrow(/URL/);
  });

  it("rejects empty and excessively nested documents", () => {
    expect(() => parseEditorContent(state([]))).toThrow(/vide/);
    let node: unknown = { type: "text", version: 1, text: "profond" };
    for (let depth = 0; depth < 22; depth++) {
      node = { type: "paragraph", version: 1, children: [node] };
    }
    expect(() => parseEditorContent(state([node]))).toThrow(/profondément/);
  });
});
