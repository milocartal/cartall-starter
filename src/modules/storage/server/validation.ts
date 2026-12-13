import "server-only";
import { createHash } from "node:crypto";
import { fileTypeFromBuffer } from "file-type";
import type { FilePurpose } from "@/generated/prisma";

const imageTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif"
]);
const genericTypes = new Set([...imageTypes, "application/pdf"]);

export function allowedFileTypes(purpose: FilePurpose) {
  return purpose === "GENERIC" ? genericTypes : imageTypes;
}

export async function validateFileContent(input: {
  bytes: Uint8Array;
  purpose: FilePurpose;
  declaredMimeType: string;
  declaredSize: number;
  maxFileSize: number;
}) {
  if (
    input.bytes.byteLength !== input.declaredSize ||
    input.bytes.byteLength > input.maxFileSize
  ) {
    throw new Error("Invalid object size");
  }
  const detected = await fileTypeFromBuffer(input.bytes);
  if (
    !detected ||
    !allowedFileTypes(input.purpose).has(detected.mime) ||
    detected.mime !== input.declaredMimeType
  ) {
    throw new Error("Invalid object type");
  }
  return {
    detectedMimeType: detected.mime,
    checksum: createHash("sha256").update(input.bytes).digest("hex")
  };
}

export async function validateFileStream(input: {
  stream: AsyncIterable<Uint8Array>;
  purpose: FilePurpose;
  declaredMimeType: string;
  declaredSize: number;
  maxFileSize: number;
}) {
  const hash = createHash("sha256");
  const signatureChunks: Uint8Array[] = [];
  let signatureLength = 0;
  let bytesRead = 0;
  const signatureLimit = 8192;

  for await (const chunk of input.stream) {
    bytesRead += chunk.byteLength;
    if (bytesRead > input.declaredSize || bytesRead > input.maxFileSize) {
      throw new Error("Invalid object size");
    }
    hash.update(chunk);
    if (signatureLength < signatureLimit) {
      const remaining = signatureLimit - signatureLength;
      const signatureChunk = chunk.subarray(0, remaining);
      signatureChunks.push(signatureChunk);
      signatureLength += signatureChunk.byteLength;
    }
  }

  if (bytesRead !== input.declaredSize) throw new Error("Invalid object size");
  const signature = new Uint8Array(signatureLength);
  let offset = 0;
  for (const chunk of signatureChunks) {
    signature.set(chunk, offset);
    offset += chunk.byteLength;
  }
  const detected = await fileTypeFromBuffer(signature);
  if (
    !detected ||
    !allowedFileTypes(input.purpose).has(detected.mime) ||
    detected.mime !== input.declaredMimeType
  ) {
    throw new Error("Invalid object type");
  }
  return {
    bytesRead,
    detectedMimeType: detected.mime,
    checksum: hash.digest("hex")
  };
}
