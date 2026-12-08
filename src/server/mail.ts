import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { escapeHtml } from "./security";
import { QUOTE_STATUS_LABELS, type QuoteStatus } from "./status";
import type { Locale } from "@/i18n/config";

let transporter: Transporter | null = null;
let transportChecked = false;

function smtpConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD);
}

function getTransport(): Transporter | null {
  if (transportChecked) return transporter;
  transportChecked = true;
  if (!smtpConfigured()) {
    transporter = null;
    return null;
  }
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: { user: process.env.SMTP_USER!, pass: process.env.SMTP_PASSWORD! },
  });
  return transporter;
}

export type MailResult = { sent: boolean; skipped?: boolean; error?: string };

async function send(to: string, subject: string, html: string, text: string): Promise<MailResult> {
  const transport = getTransport();
  if (!transport) {
    console.info(`[mail] SMTP not configured — skipped "${subject}" to ${to}`);
    return { sent: false, skipped: true };
  }
  try {
    await transport.sendMail({
      from: `"${process.env.SMTP_FROM_NAME ?? "Zouchan Copper Industries"}" <${
        process.env.SMTP_FROM_EMAIL ?? process.env.SMTP_USER
      }>`,
      to,
      subject,
      html,
      text,
    });
    return { sent: true };
  } catch (error) {
    console.error("[mail] send failed", error);
    return { sent: false, error: "send_failed" };
  }
}

function layout(title: string, bodyHtml: string, footer: string): string {
  return `<!doctype html><html><body style="margin:0;background:#f1f5f9;font-family:Segoe UI,Arial,sans-serif;color:#0f172a">
  <div style="max-width:600px;margin:0 auto;padding:24px">
    <div style="background:#0f172a;color:#fff;padding:22px 26px;border-radius:14px 14px 0 0">
      <div style="font-size:12px;letter-spacing:.16em;color:#fb923c;text-transform:uppercase">Zouchan Copper Industries</div>
      <h1 style="margin:8px 0 0;font-size:20px;font-weight:600">${escapeHtml(title)}</h1>
    </div>
    <div style="background:#fff;padding:26px;border:1px solid #e2e8f0;border-top:0;border-radius:0 0 14px 14px">
      ${bodyHtml}
    </div>
    <p style="color:#64748b;font-size:12px;text-align:center;margin-top:16px">${escapeHtml(footer)}</p>
  </div></body></html>`;
}

function row(label: string, value: string): string {
  if (!value) return "";
  return `<tr><td style="padding:6px 0;color:#64748b;font-size:13px;width:150px;vertical-align:top">${escapeHtml(
    label
  )}</td><td style="padding:6px 0;font-size:14px">${escapeHtml(value)}</td></tr>`;
}

const FOOTER: Record<Locale, string> = {
  fa: "شرکت صنایع مس ذوچن — این ایمیل به‌صورت خودکار ارسال شده است.",
  en: "Zouchan Copper Industries — this email was sent automatically.",
  tr: "Zouchan Bakır Sanayi — bu e-posta otomatik olarak gönderilmiştir.",
};

const COPY = {
  fa: {
    quoteSubject: (code: string) => `درخواست استعلام جدید — ${code}`,
    quoteTitle: "درخواست استعلام جدید",
    confirmSubject: (code: string) => `دریافت درخواست استعلام شما — ${code}`,
    confirmTitle: "درخواست شما دریافت شد",
    confirmBody:
      "درخواست استعلام شما با موفقیت ثبت شد. کارشناسان ما در حال بررسی آن هستند و در اولین فرصت با شما تماس می‌گیرند.",
    tracking: "کد پیگیری",
    contactSubject: "پیام جدید از فرم تماس",
    contactTitle: "پیام جدید",
    statusSubject: (code: string, status: string) => `به‌روزرسانی وضعیت درخواست ${code}: ${status}`,
    statusTitle: "به‌روزرسانی وضعیت درخواست",
    statusBody: "وضعیت درخواست استعلام شما به‌روزرسانی شد.",
  },
  en: {
    quoteSubject: (code: string) => `New quote request — ${code}`,
    quoteTitle: "New quote request",
    confirmSubject: (code: string) => `We received your quote request — ${code}`,
    confirmTitle: "Your request has been received",
    confirmBody:
      "Thank you — your quote request has been recorded. Our specialists are reviewing it and will contact you shortly.",
    tracking: "Tracking code",
    contactSubject: "New message from the contact form",
    contactTitle: "New message",
    statusSubject: (code: string, status: string) => `Quote ${code} status update: ${status}`,
    statusTitle: "Quote status update",
    statusBody: "The status of your quote request has been updated.",
  },
  tr: {
    quoteSubject: (code: string) => `Yeni teklif talebi — ${code}`,
    quoteTitle: "Yeni teklif talebi",
    confirmSubject: (code: string) => `Teklif talebinizi aldık — ${code}`,
    confirmTitle: "Talebiniz alındı",
    confirmBody:
      "Teklif talebiniz kaydedildi. Uzmanlarımız talebinizi inceliyor ve kısa süre içinde sizinle iletişime geçecek.",
    tracking: "Takip kodu",
    contactSubject: "İletişim formundan yeni mesaj",
    contactTitle: "Yeni mesaj",
    statusSubject: (code: string, status: string) => `Teklif ${code} durum güncellemesi: ${status}`,
    statusTitle: "Teklif durumu güncellendi",
    statusBody: "Teklif talebinizin durumu güncellendi.",
  },
} as const;

export type QuoteMailData = {
  trackingCode: string;
  locale: Locale;
  fullName: string;
  company: string;
  email: string;
  phone: string;
  country: string;
  productName?: string | null;
  alloyGrade?: string | null;
  shape?: string | null;
  dimensions?: string | null;
  quantity?: string | null;
  requirements?: string | null;
  attachmentCount: number;
};

const LABELS: Record<Locale, Record<string, string>> = {
  fa: {
    name: "نام",
    company: "شرکت",
    email: "ایمیل",
    phone: "تلفن",
    country: "کشور",
    product: "محصول",
    alloy: "آلیاژ",
    shape: "شکل مقطع",
    dimensions: "ابعاد",
    quantity: "مقدار",
    requirements: "الزامات فنی",
    attachments: "فایل‌های پیوست",
  },
  en: {
    name: "Name",
    company: "Company",
    email: "Email",
    phone: "Phone",
    country: "Country",
    product: "Product",
    alloy: "Alloy",
    shape: "Shape",
    dimensions: "Dimensions",
    quantity: "Quantity",
    requirements: "Requirements",
    attachments: "Attachments",
  },
  tr: {
    name: "Ad",
    company: "Şirket",
    email: "E-posta",
    phone: "Telefon",
    country: "Ülke",
    product: "Ürün",
    alloy: "Alaşım",
    shape: "Kesit şekli",
    dimensions: "Ölçüler",
    quantity: "Miktar",
    requirements: "Gereksinimler",
    attachments: "Ekler",
  },
};

export async function notifyNewQuote(data: QuoteMailData): Promise<MailResult> {
  const to = process.env.SALES_NOTIFICATION_EMAIL ?? "info@zouchan.com";
  const copy = COPY[data.locale];
  const l = LABELS[data.locale];
  const body = `<table style="width:100%;border-collapse:collapse">
    ${row(copy.tracking, data.trackingCode)}
    ${row(l.name, data.fullName)}
    ${row(l.company, data.company)}
    ${row(l.email, data.email)}
    ${row(l.phone, data.phone)}
    ${row(l.country, data.country)}
    ${row(l.product, data.productName ?? "")}
    ${row(l.alloy, data.alloyGrade ?? "")}
    ${row(l.shape, data.shape ?? "")}
    ${row(l.dimensions, data.dimensions ?? "")}
    ${row(l.quantity, data.quantity ?? "")}
    ${row(l.requirements, data.requirements ?? "")}
    ${row(l.attachments, String(data.attachmentCount))}
  </table>`;
  return send(to, copy.quoteSubject(data.trackingCode), layout(copy.quoteTitle, body, FOOTER[data.locale]), body);
}

export async function sendQuoteConfirmation(data: QuoteMailData): Promise<MailResult> {
  const copy = COPY[data.locale];
  const body = `<p style="font-size:15px;line-height:1.6">${escapeHtml(copy.confirmBody)}</p>
    <p style="margin-top:18px;padding:14px 16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;font-family:ui-monospace,monospace;font-size:18px;letter-spacing:.12em">
      ${escapeHtml(data.trackingCode)}</p>
    <p style="color:#64748b;font-size:12px">${escapeHtml(copy.tracking)}</p>`;
  return send(
    data.email,
    copy.confirmSubject(data.trackingCode),
    layout(copy.confirmTitle, body, FOOTER[data.locale]),
    `${copy.confirmTitle} — ${copy.tracking}: ${data.trackingCode}`
  );
}

export type ContactMailData = {
  locale: Locale;
  type: string;
  name: string;
  company?: string | null;
  email: string;
  phone?: string | null;
  country?: string | null;
  subject: string;
  message: string;
};

export async function notifyContactMessage(data: ContactMailData): Promise<MailResult> {
  const to = process.env.SALES_NOTIFICATION_EMAIL ?? "info@zouchan.com";
  const copy = COPY[data.locale];
  const l = LABELS[data.locale];
  const body = `<table style="width:100%;border-collapse:collapse">
    ${row("Type", data.type)}
    ${row(l.name, data.name)}
    ${row(l.company, data.company ?? "")}
    ${row(l.email, data.email)}
    ${row(l.phone, data.phone ?? "")}
    ${row(l.country, data.country ?? "")}
    ${row("Subject", data.subject)}
  </table>
  <p style="margin-top:16px;white-space:pre-wrap;font-size:14px;line-height:1.6">${escapeHtml(data.message)}</p>`;
  return send(to, copy.contactSubject, layout(copy.contactTitle, body, FOOTER[data.locale]), data.message);
}

export async function sendQuoteStatusUpdate(
  data: { trackingCode: string; email: string; locale: Locale; status: QuoteStatus }
): Promise<MailResult> {
  const copy = COPY[data.locale];
  const label = QUOTE_STATUS_LABELS[data.status][data.locale];
  const body = `<p style="font-size:15px;line-height:1.6">${escapeHtml(copy.statusBody)}</p>
    <p style="margin-top:16px;font-size:16px"><strong>${escapeHtml(data.trackingCode)}</strong> — ${escapeHtml(
      label
    )}</p>`;
  return send(
    data.email,
    copy.statusSubject(data.trackingCode, label),
    layout(copy.statusTitle, body, FOOTER[data.locale]),
    `${copy.statusTitle}: ${label}`
  );
}
