import fs from "node:fs";
import path from "node:path";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

export function createR2Client(config) {
  assertR2Config(config);
  const accountId = normalizeAccountId(config.accountId);
  return new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey
    }
  });
}

function normalizeAccountId(value) {
  const raw = String(value).trim();
  if (!raw.includes("cloudflarestorage.com")) return raw;

  const url = new URL(raw.startsWith("http") ? raw : `https://${raw}`);
  const suffix = ".r2.cloudflarestorage.com";
  if (!url.hostname.endsWith(suffix)) {
    throw new Error("R2_ACCOUNT_ID contains an invalid R2 endpoint");
  }
  return url.hostname.slice(0, -suffix.length);
}

export async function uploadFile(client, config, filePath, key) {
  await client.send(
    new PutObjectCommand({
      Bucket: config.bucket,
      Key: key,
      Body: fs.createReadStream(filePath),
      ContentType: contentType(filePath),
      CacheControl: "public, max-age=31536000, immutable"
    })
  );
}

export function listAudioFiles(root) {
  const files = [];
  walk(path.resolve(root), files);
  return files
    .filter((file) => /\.(mp3|m4a|opus|wma)$/i.test(file))
    .sort((left, right) => left.localeCompare(right, "fr"));
}

export function objectKey(root, filePath) {
  return path.relative(path.resolve(root), filePath).split(path.sep).join("/");
}

function walk(directory, files) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) walk(absolute, files);
    else if (entry.isFile()) files.push(absolute);
  }
}

function assertR2Config(config) {
  for (const field of ["accountId", "accessKeyId", "secretAccessKey", "bucket"]) {
    if (!config[field]) throw new Error(`Missing R2 configuration: ${field}`);
  }
}

function contentType(filePath) {
  const extension = path.extname(filePath).toLowerCase();
  if (extension === ".mp3") return "audio/mpeg";
  if (extension === ".m4a") return "audio/mp4";
  if (extension === ".opus") return "audio/ogg";
  if (extension === ".wma") return "audio/x-ms-wma";
  return "application/octet-stream";
}
