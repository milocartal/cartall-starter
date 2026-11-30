import "server-only";
import { S3Client } from "@aws-sdk/client-s3";
import { getStorageEnv } from "@/env";

let storageClient: S3Client | undefined;
const storageConfig = getStorageEnv();

export function getStorageClient() {
  const config = storageConfig;
  if (!config) throw new Error("Storage is disabled.");
  storageClient ??= new S3Client({
    endpoint: config.endpoint,
    region: config.region,
    forcePathStyle: config.forcePathStyle,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey
    }
  });
  return { client: storageClient, config };
}
