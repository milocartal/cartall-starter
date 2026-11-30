import { Buffer } from "node:buffer";
import { describe, expect, it } from "vitest";
import { validateFileContent } from "@/modules/storage/server/validation";

const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1sAAAAASUVORK5CYII=",
  "base64"
);

describe("storage content validation", () => {
  it("detects the real type and computes a checksum", async () => {
    await expect(
      validateFileContent({
        bytes: png,
        purpose: "USER_AVATAR",
        declaredMimeType: "image/png",
        declaredSize: png.byteLength,
        maxFileSize: 1024
      })
    ).resolves.toMatchObject({
      detectedMimeType: "image/png",
      checksum: expect.stringMatching(/^[a-f0-9]{64}$/)
    });
  });

  it("rejects spoofed MIME types and incorrect sizes", async () => {
    await expect(
      validateFileContent({
        bytes: png,
        purpose: "USER_AVATAR",
        declaredMimeType: "image/jpeg",
        declaredSize: png.byteLength,
        maxFileSize: 1024
      })
    ).rejects.toThrow("type");
    await expect(
      validateFileContent({
        bytes: png,
        purpose: "GENERIC",
        declaredMimeType: "image/png",
        declaredSize: png.byteLength + 1,
        maxFileSize: 1024
      })
    ).rejects.toThrow("size");
  });
});
