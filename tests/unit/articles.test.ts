import { describe, expect, it } from "vitest";
import { articleInput, articleListInput } from "@/modules/articles/schemas";
import { toSlug } from "@/lib/utils";

const validArticle = {
  title: "Article de démonstration",
  bodyTxt: "Contenu",
  bodyHtml: "<p>Contenu</p>",
  bodyJson:
    '{"root":{"children":[{"children":[{"text":"Contenu","type":"text","version":1}],"type":"paragraph","version":1}],"type":"root","version":1}}',
  status: "DRAFT" as const
};

describe("article input", () => {
  it("accepts bounded structured content", () => {
    expect(articleInput.parse(validArticle)).toEqual(validArticle);
  });

  it("rejects malformed JSON and oversized pagination", () => {
    expect(() =>
      articleInput.parse({ ...validArticle, bodyJson: "{" })
    ).toThrow();
    expect(() => articleListInput.parse({ page: 1, pageSize: 51 })).toThrow();
  });
});

describe("article slugs", () => {
  it("normalizes accents and punctuation", () => {
    expect(toSlug("  Déjà vu : l'été !  ")).toBe("deja-vu-l-ete");
  });

  it("never returns unsafe URL separators", () => {
    expect(toSlug("../../Admin / Secrets")).toBe("admin-secrets");
  });
});
