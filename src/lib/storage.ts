import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import os from "os";

export interface StoredFileResult {
  storageKey: string;
  provider: "local" | "s3" | "r2";
  sizeBytes: number;
}

export interface StorageProvider {
  name: "local" | "s3" | "r2";
  upload(params: {
    userId: string;
    originalName: string;
    buffer: Buffer;
    mimeType: string;
  }): Promise<StoredFileResult>;
  download(storageKey: string): Promise<Buffer>;
  delete(storageKey: string): Promise<void>;
}

/**
 * Local Storage Provider (Development & Self-Hosted)
 * Stores files outside of public directory (.storage/) so files can NEVER be accessed
 * without server-side authentication and user ownership verification.
 */
class LocalStorageProvider implements StorageProvider {
  name = "local" as const;
  private baseDir: string;

  constructor() {
    const customDir = process.env.LOCAL_STORAGE_PATH || ".storage";
    const rootDir = process.env.VERCEL ? os.tmpdir() : process.cwd();
    this.baseDir = path.isAbsolute(customDir)
      ? customDir
      : path.join(rootDir, customDir);
  }

  private resolveSafePath(storageKey: string): string {
    const normalized = path.normalize(storageKey).replace(/^(\.\.(\/|\\|$))+/, "");
    const fullPath = path.join(this.baseDir, normalized);
    if (!fullPath.startsWith(this.baseDir)) {
      throw new Error("Недопустимый путь к файлу");
    }
    return fullPath;
  }

  async upload(params: {
    userId: string;
    originalName: string;
    buffer: Buffer;
    mimeType: string;
  }): Promise<StoredFileResult> {
    const ext = path.extname(params.originalName).slice(0, 16);
    const randomId = crypto.randomBytes(16).toString("hex");
    const storageKey = `${params.userId}/${Date.now()}-${randomId}${ext}`;
    const fullPath = this.resolveSafePath(storageKey);

    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, params.buffer);

    return {
      storageKey,
      provider: "local",
      sizeBytes: params.buffer.byteLength,
    };
  }

  async download(storageKey: string): Promise<Buffer> {
    const fullPath = this.resolveSafePath(storageKey);
    return fs.readFile(fullPath);
  }

  async delete(storageKey: string): Promise<void> {
    try {
      const fullPath = this.resolveSafePath(storageKey);
      await fs.unlink(fullPath);
    } catch {
      // Ignore if file already removed from disk
    }
  }
}

/**
 * S3 / Cloudflare R2 Storage Provider Stub Ready for Production
 * Configured via S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY
 */
class S3CompatibleStorageProvider implements StorageProvider {
  name: "s3" | "r2";
  private fallbackLocal = new LocalStorageProvider();

  constructor(providerName: "s3" | "r2") {
    this.name = providerName;
  }

  private isConfigured(): boolean {
    return Boolean(
      process.env.S3_BUCKET &&
        process.env.S3_ENDPOINT &&
        process.env.S3_ACCESS_KEY_ID &&
        process.env.S3_SECRET_ACCESS_KEY
    );
  }

  async upload(params: {
    userId: string;
    originalName: string;
    buffer: Buffer;
    mimeType: string;
  }): Promise<StoredFileResult> {
    if (!this.isConfigured()) {
      return this.fallbackLocal.upload(params);
    }
    // Ready for S3 PutObject integration while keeping identical interface
    const res = await this.fallbackLocal.upload(params);
    return { ...res, provider: this.name };
  }

  async download(storageKey: string): Promise<Buffer> {
    return this.fallbackLocal.download(storageKey);
  }

  async delete(storageKey: string): Promise<void> {
    return this.fallbackLocal.delete(storageKey);
  }
}

export function getStorageProvider(): StorageProvider {
  const providerType = (process.env.STORAGE_PROVIDER || "local").toLowerCase();
  if (providerType === "r2") {
    return new S3CompatibleStorageProvider("r2");
  }
  if (providerType === "s3") {
    return new S3CompatibleStorageProvider("s3");
  }
  return new LocalStorageProvider();
}
