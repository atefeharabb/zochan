import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { contactSchema, flattenIssues } from "@/server/validation";
import { clientIp, isSameOrigin, rateLimit, sanitizeLine, sanitizeText } from "@/server/security";
import { notifyContactMessage } from "@/server/mail";

export async function POST(request: Request) {
  if (!(await isSameOrigin())) {
    return NextResponse.json({ ok: false, error: "forbidden_origin" }, { status: 403 });
  }

  const ip = await clientIp();
  const limit = rateLimit(`contact:${ip}`, 5, 10 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "rate_limited" },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_body" }, { status: 400 });
  }

  const parsed = contactSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "validation", issues: flattenIssues(parsed.error) }, { status: 422 });
  }

  const data = parsed.data;

  try {
    await prisma.contactMessage.create({
      data: {
        type: data.type,
        name: sanitizeLine(data.name, 120),
        company: data.company ? sanitizeLine(data.company, 160) : null,
        email: data.email.toLowerCase(),
        phone: data.phone ? sanitizeLine(data.phone, 40) : null,
        country: data.country ? sanitizeLine(data.country, 80) : null,
        subject: sanitizeLine(data.subject, 200),
        message: sanitizeText(data.message, 5000),
        locale: data.locale,
        ip,
      },
    });

    await notifyContactMessage({
      locale: data.locale,
      type: data.type,
      name: data.name,
      company: data.company,
      email: data.email,
      phone: data.phone,
      country: data.country,
      subject: data.subject,
      message: data.message,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[contact] failed", error);
    return NextResponse.json({ ok: false, error: "server_error" }, { status: 500 });
  }
}
