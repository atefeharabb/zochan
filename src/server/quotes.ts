import "server-only";
import { prisma } from "@/lib/prisma";
import { generateTrackingCode, sanitizeLine, sanitizeText } from "./security";
import type { QuoteInput } from "./validation";
import type { StoredFile } from "./storage";

export type CreateQuoteResult = { ok: true; trackingCode: string } | { ok: false; error: string };

export async function createQuoteRequest(
  input: QuoteInput,
  files: StoredFile[] = []
): Promise<CreateQuoteResult> {
  const product = input.productId
    ? await prisma.product.findFirst({ where: { id: input.productId, deletedAt: null } })
    : null;

  for (let attempt = 0; attempt < 5; attempt++) {
    const trackingCode = generateTrackingCode();
    try {
      const created = await prisma.quoteRequest.create({
        data: {
          trackingCode,
          status: "new",
          locale: input.locale,
          fullName: sanitizeLine(input.fullName, 120),
          company: sanitizeLine(input.company, 160),
          email: input.email.toLowerCase(),
          phone: sanitizeLine(input.phone, 40),
          country: sanitizeLine(input.country, 80),
          productId: product?.id ?? null,
          productName: sanitizeLine(input.productName, 200),
          alloyGrade: sanitizeLine(input.alloyGrade ?? "", 120),
          shape: sanitizeLine(input.shape ?? "", 60),
          diameter: sanitizeLine(input.diameter ?? "", 60),
          length: sanitizeLine(input.length ?? "", 60),
          quantity: sanitizeLine(input.quantity ?? "", 60),
          unit: sanitizeLine(input.unit ?? "", 20),
          requirements: sanitizeText(input.requirements ?? "", 4000),
          attachments: {
            create: files.map((file) => ({
              filename: file.filename,
              path: file.path,
              mime: file.mime,
              size: file.size,
            })),
          },
        },
      });
      return { ok: true, trackingCode: created.trackingCode };
    } catch (error) {
      const isUnique =
        typeof error === "object" && error !== null && "code" in error && (error as { code: string }).code === "P2002";
      if (!isUnique) {
        console.error("[quote] create failed", error);
        return { ok: false, error: "create_failed" };
      }
    }
  }
  return { ok: false, error: "tracking_collision" };
}

export async function findQuoteByTracking(trackingCode: string) {
  return prisma.quoteRequest.findUnique({
    where: { trackingCode: trackingCode.trim().toUpperCase() },
    include: { attachments: true, product: { include: { translations: true } } },
  });
}
