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
