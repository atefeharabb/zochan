import { NextResponse } from "next/server";
import { quoteSchema, flattenIssues } from "@/server/validation";
import { clientIp, isSameOrigin, rateLimit } from "@/server/security";
import { createQuoteRequest } from "@/server/quotes";
import { storeUpload, type StoredFile } from "@/server/storage";
import { notifyNewQuote, sendQuoteConfirmation } from "@/server/mail";
import type { Locale } from "@/i18n/config";

export async function POST(request: Request) {
  if (!(await isSameOrigin())) {
    return NextResponse.json({ ok: false, error: "forbidden_origin" }, { status: 403 });
  }

  const ip = await clientIp();
  const limit = rateLimit(`quote:${ip}`, 5, 15 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "rate_limited" },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_body" }, { status: 400 });
  }

  const payload = {
    locale: form.get("locale") ?? "en",
    productId: form.get("productId") ?? "",
    productName: form.get("productName") ?? "",
    alloyGrade: form.get("alloyGrade") ?? "",
    shape: form.get("shape") ?? "",
    diameter: form.get("diameter") ?? "",
    length: form.get("length") ?? "",
    quantity: form.get("quantity") ?? "",
    unit: form.get("unit") ?? "",
    requirements: form.get("requirements") ?? "",
    fullName: form.get("fullName") ?? "",
    company: form.get("company") ?? "",
    email: form.get("email") ?? "",
    phone: form.get("phone") ?? "",
    country: form.get("country") ?? "",
    consent: form.get("consent") ?? false,
  };

  const parsed = quoteSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "validation", issues: flattenIssues(parsed.error) }, { status: 422 });
  }

  const files = form.getAll("attachments").filter((entry): entry is File => entry instanceof File && entry.size > 0);
  if (files.length > 3) {
    return NextResponse.json({ ok: false, error: "too_many_files" }, { status: 422 });
  }

  const stored: StoredFile[] = [];
  for (const file of files) {
    const result = await storeUpload(file, { kind: "quotes", allowImages: true, visibility: "private" });
    if (!result.ok) {
      const error =
        result.code === "too_large" ? "file_too_large" : result.code === "corrupt" ? "file_corrupt" : "file_type";
      return NextResponse.json({ ok: false, error }, { status: 422 });
    }
    stored.push(result.file);
  }

  const created = await createQuoteRequest(parsed.data, stored);
  if (!created.ok) {
    return NextResponse.json({ ok: false, error: created.error }, { status: 500 });
  }

  const locale = parsed.data.locale as Locale;
  const dimensions = [parsed.data.diameter, parsed.data.length].filter(Boolean).join(" × ");
  const mailData = {
    trackingCode: created.trackingCode,
    locale,
    fullName: parsed.data.fullName,
    company: parsed.data.company,
    email: parsed.data.email,
    phone: parsed.data.phone,
    country: parsed.data.country,
    productName: parsed.data.productName,
    alloyGrade: parsed.data.alloyGrade,
    shape: parsed.data.shape,
    dimensions,
    quantity: [parsed.data.quantity, parsed.data.unit].filter(Boolean).join(" "),
    requirements: parsed.data.requirements,
    attachmentCount: stored.length,
  };

  await Promise.all([notifyNewQuote(mailData), sendQuoteConfirmation(mailData)]);

  return NextResponse.json({ ok: true, trackingCode: created.trackingCode });
}
