import { Buffer } from "node:buffer";
import { describe, expect, it } from "vitest";
import {
  validateFileContent,
  validateFileStream
} from "@/modules/storage/server/validation";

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

  it("validates a chunked stream without buffering the whole object", async () => {
    const padding = Buffer.alloc(2 * 1024 * 1024, 0);
    const bytes = Buffer.concat([png, padding]);

    async function* chunks() {
      for (let offset = 0; offset < bytes.byteLength; offset += 4096) {
        yield bytes.subarray(offset, offset + 4096);
      }
    }

    await expect(
      validateFileStream({
        stream: chunks(),
        purpose: "GENERIC",
        declaredMimeType: "image/png",
        declaredSize: bytes.byteLength,
        maxFileSize: bytes.byteLength
      })
    ).resolves.toMatchObject({
      bytesRead: bytes.byteLength,
      detectedMimeType: "image/png",
      checksum: expect.stringMatching(/^[a-f0-9]{64}$/)
    });
  });

  it("stops reading as soon as the declared size is exceeded", async () => {
    let consumedChunks = 0;
    async function* oversizedStream() {
      for (let index = 0; index < 100; index += 1) {
        consumedChunks += 1;
        yield Buffer.alloc(1024, index);
      }
    }

    await expect(
      validateFileStream({
        stream: oversizedStream(),
        purpose: "GENERIC",
        declaredMimeType: "image/png",
        declaredSize: 1024,
        maxFileSize: 2048
      })
    ).rejects.toThrow("size");
    expect(consumedChunks).toBe(2);
  });
});
