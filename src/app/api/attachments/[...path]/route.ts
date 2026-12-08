import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/auth";

const MIME: Record<string, string> = {
  ".pdf": "application/pdf",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Unauthorised", { status: 401 });

  const { path: segments } = await params;
  const relative = segments.join("/");
  const root = path.join(process.cwd(), ".storage");
  const absolute = path.resolve(root, relative);

  if (!absolute.startsWith(path.resolve(root) + path.sep)) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const extension = path.extname(absolute).toLowerCase();
  const contentType = MIME[extension];
  if (!contentType) return new NextResponse("Unsupported file", { status: 415 });

  try {
    const file = await fs.readFile(absolute);
    return new NextResponse(file, {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="${path.basename(absolute)}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
