import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { articleService } from "@/modules/articles/server/article.service";
import { createCaller } from "@/server/api/root";
import { db } from "@/server/db";
import { canReadStoredFile } from "@/modules/storage/server/storage.service";

const runId = randomUUID();
const ownerId = `owner-${runId}`;
const outsiderId = `outsider-${runId}`;
const adminId = `admin-${runId}`;
const articleIds: string[] = [];
const fileIds: string[] = [];

const articleInput = {
  title: `Article integration ${runId}`,
  bodyTxt: "Contenu initial",
  bodyHtml: "<p>Contenu initial</p>",
  bodyJson:
    '{"root":{"children":[{"children":[{"text":"Contenu initial","type":"text","version":1}],"type":"paragraph","version":1}],"type":"root","version":1}}',
  status: "DRAFT" as const
};

async function createContext(userId: string) {
  const user = await db.user.findUniqueOrThrow({ where: { id: userId } });
  const session = await db.session.create({
    data: {
      id: `session-${randomUUID()}`,
      token: `token-${randomUUID()}`,
      userId,
      expiresAt: new Date(Date.now() + 60_000)
    }
  });

  return {
    db,
    headers: new Headers(),
    requestId: randomUUID(),
    session: { user, session }
  };
}

beforeAll(async () => {
  await db.user.createMany({
    data: [
      {
        id: ownerId,
        name: "Owner",
        email: `${ownerId}@example.test`,
        emailVerified: true,
        role: "user"
      },
      {
        id: outsiderId,
        name: "Outsider",
        email: `${outsiderId}@example.test`,
        emailVerified: true,
        role: "user"
      },
      {
        id: adminId,
        name: "Admin",
        email: `${adminId}@example.test`,
        emailVerified: true,
        role: "admin"
      }
    ]
  });
});

afterAll(async () => {
  await db.article.deleteMany({ where: { id: { in: articleIds } } });
  await db.file.deleteMany({ where: { id: { in: fileIds } } });
  await db.session.deleteMany({
    where: { userId: { in: [ownerId, outsiderId, adminId] } }
  });
  await db.user.deleteMany({
    where: { id: { in: [ownerId, outsiderId, adminId] } }
  });
  await db.$disconnect();
});

describe("PostgreSQL resource permissions", () => {
  it("enforces article ownership and explicit global-admin override", async () => {
    const article = await articleService.create(ownerId, {
      ...articleInput,
      bodyHtml: '<img src="https://attacker.test/tracker">',
      bodyTxt: "Texte forgé"
    });
    articleIds.push(article.id);
    expect(article.bodyHtml).toBe("<p>Contenu initial</p>");
    expect(article.bodyTxt).toBe("Contenu initial");

    await expect(
      articleService.update(outsiderId, article.id, {
        ...articleInput,
        title: "Modification interdite"
      })
    ).rejects.toMatchObject({ code: "NOT_FOUND" });

    const updated = await articleService.update(
      adminId,
      article.id,
      { ...articleInput, title: "Modification administrateur" },
      true
    );
    expect(updated.title).toBe("Modification administrateur");
  });

  it("only exposes published articles on public reads", async () => {
    const draft = await articleService.create(ownerId, {
      ...articleInput,
      title: `Brouillon ${runId}`
    });
    articleIds.push(draft.id);
    await expect(
      articleService.getPublic({ id: draft.id })
    ).resolves.toBeNull();

    const published = await articleService.update(ownerId, draft.id, {
      ...articleInput,
      title: `Publié ${runId}`,
      status: "PUBLISHED"
    });
    await expect(
      articleService.getPublic({ id: published.id })
    ).resolves.toMatchObject({ id: published.id, status: "PUBLISHED" });
  });

  it("binds editor images to their owner and publication state", async () => {
    const fileId = randomUUID();
    fileIds.push(fileId);
    await db.file.create({
      data: {
        id: fileId,
        key: `test/article-image-${fileId}`,
        name: "article.png",
        mimeType: "image/png",
        detectedMimeType: "image/png",
        size: 1,
        status: "READY",
        purpose: "ARTICLE_IMAGE",
        ownerId
      }
    });
    const bodyJson = JSON.stringify({
      root: {
        type: "root",
        version: 1,
        children: [
          { type: "image", version: 1, fileId, altText: "Illustration" }
        ]
      }
    });
    const article = await articleService.create(ownerId, {
      ...articleInput,
      title: `Article image ${runId}`,
      bodyJson
    });
    articleIds.push(article.id);
    await expect(
      db.file.findUniqueOrThrow({ where: { id: fileId } })
    ).resolves.toMatchObject({ articleId: article.id });
    const attachedImage = await db.file.findUniqueOrThrow({
      where: { id: fileId }
    });
    await expect(canReadStoredFile(outsiderId, attachedImage)).resolves.toBe(
      false
    );

    await expect(
      articleService.create(outsiderId, {
        ...articleInput,
        title: `Image volée ${runId}`,
        bodyJson
      })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });

    await articleService.update(ownerId, article.id, {
      ...articleInput,
      title: article.title,
      bodyJson,
      status: "PUBLISHED"
    });
    await expect(canReadStoredFile(outsiderId, attachedImage)).resolves.toBe(
      true
    );
  });

  it("paginates, searches and sorts owned articles without leaking another owner", async () => {
    const ownerArticle = await articleService.create(ownerId, {
      ...articleInput,
      title: `Article integration pagination ${runId}`
    });
    const outsiderArticle = await articleService.create(outsiderId, {
      ...articleInput,
      title: `Secret outsider ${runId}`
    });
    articleIds.push(ownerArticle.id, outsiderArticle.id);

    const result = await articleService.listMinePage(ownerId, {
      page: 1,
      pageSize: 1,
      search: "Article integration",
      sort: "title",
      order: "asc"
    });
    expect(result.pageSize).toBe(1);
    expect(result.items).toHaveLength(1);
    expect(result.items[0]?.authorId).toBe(ownerId);
    expect(result.items.some((item) => item.id === outsiderArticle.id)).toBe(
      false
    );
  });

  it("rejects platform administration for a regular user", async () => {
    const regularCaller = createCaller(await createContext(outsiderId));
    await expect(regularCaller.user.list()).rejects.toMatchObject({
      code: "FORBIDDEN"
    });

    const adminCaller = createCaller(await createContext(adminId));
    await expect(
      adminCaller.user.list({
        page: 1,
        pageSize: 10,
        search: "Admin",
        sort: "name",
        order: "asc"
      })
    ).resolves.toMatchObject({
      items: [expect.objectContaining({ id: adminId })]
    });
  });
});
