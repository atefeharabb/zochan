import "server-only";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

export type StoredFile = {
  filename: string;
  path: string;
  mime: string;
  size: number;
  width?: number;
  height?: number;
};

export type UploadFailure =
  | "too_large"
  | "empty"
  | "bad_type"
  | "bad_extension"
  | "corrupt";

export type UploadResult = { ok: true; file: StoredFile } | { ok: false; code: UploadFailure };

const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const DOCUMENT_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
};

const ALLOWED_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "pdf"]);
const BLOCKED_EXTENSIONS = new Set([
  "exe", "dll", "bat", "cmd", "com", "js", "mjs", "cjs", "php", "phtml", "asp", "aspx",
  "jsp", "sh", "ps1", "vbs", "scr", "msi", "jar", "html", "htm", "svg", "zip", "rar", "7z",
]);

function uploadRoot(): string {
  return path.join(process.cwd(), "public", "uploads");
}

function maxBytes(): number {
  const configured = Number(process.env.UPLOAD_MAX_BYTES ?? 10 * 1024 * 1024);
  return Number.isFinite(configured) && configured > 0 ? configured : 10 * 1024 * 1024;
}

function safeName(original: string): string {
  const base = path.basename(original).replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
  return base || "file";
}

async function detectType(buffer: Buffer): Promise<string | null> {
  if (buffer.length < 12) return null;
  if (buffer.subarray(0, 4).toString("latin1") === "%PDF") return "application/pdf";
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "image/jpeg";
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
    return "image/png";
  if (
    buffer.subarray(0, 4).toString("latin1") === "RIFF" &&
    buffer.subarray(8, 12).toString("latin1") === "WEBP"
  )
    return "image/webp";
  return null;
}

export async function storeUpload(
  file: File,
  options: {
    kind: "quotes" | "documents" | "media";
    allowImages?: boolean;
    optimizeImage?: boolean;
    /** Private files live outside /public and are streamed through an authenticated route. */
    visibility?: "public" | "private";
  } = { kind: "documents" }
): Promise<UploadResult> {
  const allowImages = options.allowImages ?? true;
  const privateStorage = options.visibility === "private";
  if (!file || file.size === 0) return { ok: false, code: "empty" };
  if (file.size > maxBytes()) return { ok: false, code: "too_large" };

  const extension = path.extname(file.name).replace(".", "").toLowerCase();
  if (!extension || BLOCKED_EXTENSIONS.has(extension)) return { ok: false, code: "bad_extension" };
  if (!ALLOWED_EXTENSIONS.has(extension)) return { ok: false, code: "bad_extension" };

  const buffer = Buffer.from(await file.arrayBuffer());
  const detected = await detectType(buffer);
  if (!detected) return { ok: false, code: "bad_type" };

  const isImage = detected in IMAGE_TYPES;
  if (!isImage && !(detected in DOCUMENT_TYPES)) return { ok: false, code: "bad_type" };
  if (isImage && !allowImages) return { ok: false, code: "bad_type" };
  if (file.type && !isImage && file.type !== detected) return { ok: false, code: "bad_type" };

  const now = new Date();
  const baseRoot = privateStorage ? path.join(process.cwd(), ".storage") : uploadRoot();
  const folder = path.join(
    baseRoot,
    options.kind,
    String(now.getFullYear()),
    String(now.getMonth() + 1).padStart(2, "0")
  );
  await fs.mkdir(folder, { recursive: true });

  const id = crypto.randomBytes(10).toString("hex");
  let filename = `${id}-${safeName(file.name)}`;
  let outBuffer = buffer;
  let width: number | undefined;
  let height: number | undefined;
  let mime = detected;

  if (isImage) {
    try {
      const pipeline = sharp(buffer, { limitInputPixels: 80_000_000 }).rotate();
      const meta = await pipeline.metadata();
      width = meta.width;
      height = meta.height;
      outBuffer = await pipeline
        .resize({ width: 2000, withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer();
      mime = "image/webp";
      filename = `${id}.webp`;
    } catch {
      return { ok: false, code: "corrupt" };
    }
  }

  const absolute = path.join(folder, filename);
  await fs.writeFile(absolute, outBuffer, { flag: "wx" });

  if (privateStorage) {
    const relative = path
      .relative(path.join(process.cwd(), ".storage"), absolute)
      .split(path.sep)
      .join("/");
    return {
      ok: true,
      file: {
        filename: safeName(file.name),
        path: `/api/attachments/${relative}`,
        mime,
        size: outBuffer.length,
        width,
        height,
      },
    };
  }

  const relative = path.relative(path.join(process.cwd(), "public"), absolute).split(path.sep).join("/");
  return {
    ok: true,
    file: { filename: safeName(file.name), path: `/${relative}`, mime, size: outBuffer.length, width, height },
  };
}

export async function deleteUpload(publicPath: string): Promise<void> {
  if (!publicPath.startsWith("/uploads/")) return;
  const absolute = path.join(process.cwd(), "public", publicPath.replace(/^\/+/, ""));
  const root = path.resolve(uploadRoot());
  if (!path.resolve(absolute).startsWith(root)) return;
  await fs.unlink(absolute).catch(() => {});
}

/**
 * S3-compatible storage can be added here without touching call sites:
 * branch on process.env.STORAGE_DRIVER === "s3" and return a CDN URL in
 * `StoredFile.path`. Local disk remains the development default.
 */
export const storageDriver = process.env.STORAGE_DRIVER === "s3" ? "s3" : "local";
