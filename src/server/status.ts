export const QUOTE_STATUSES = [
  "new",
  "reviewing",
  "quoted",
  "negotiating",
  "approved",
  "rejected",
  "completed",
] as const;

export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

export const QUOTE_STATUS_LABELS: Record<QuoteStatus, Record<"fa" | "en" | "tr", string>> = {
  new: { fa: "جدید", en: "New", tr: "Yeni" },
  reviewing: { fa: "در بررسی", en: "Reviewing", tr: "İnceleniyor" },
  quoted: { fa: "پیشنهاد ارسال شد", en: "Quoted", tr: "Teklif verildi" },
  negotiating: { fa: "در مذاکره", en: "Negotiating", tr: "Görüşülüyor" },
  approved: { fa: "تأیید شده", en: "Approved", tr: "Onaylandı" },
  rejected: { fa: "رد شده", en: "Rejected", tr: "Reddedildi" },
  completed: { fa: "تکمیل شده", en: "Completed", tr: "Tamamlandı" },
};

export const QUOTE_STATUS_TONES: Record<QuoteStatus, string> = {
  new: "bg-industrial-50 text-industrial-700 ring-industrial-200",
  reviewing: "bg-amber-50 text-amber-700 ring-amber-200",
  quoted: "bg-violet-50 text-violet-700 ring-violet-200",
  negotiating: "bg-orange-50 text-orange-700 ring-orange-200",
  approved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  rejected: "bg-rose-50 text-rose-700 ring-rose-200",
  completed: "bg-slate-100 text-slate-700 ring-slate-200",
};

export const CONTACT_STATUSES = ["new", "read", "replied", "archived"] as const;
export type ContactStatus = (typeof CONTACT_STATUSES)[number];

export const CONTACT_STATUS_LABELS: Record<ContactStatus, string> = {
  new: "New",
  read: "Read",
  replied: "Replied",
  archived: "Archived",
};

export const MESSAGE_TYPES = ["contact", "cooperation", "agency", "career"] as const;

export const TRANSLATION_STATUSES = ["completed", "draft", "needs_review", "missing"] as const;
export type TranslationStatus = (typeof TRANSLATION_STATUSES)[number];

export const TRANSLATION_STATUS_LABELS: Record<TranslationStatus, string> = {
  completed: "Completed",
  draft: "Draft",
  needs_review: "Needs review",
  missing: "Missing",
};

export const TRANSLATION_STATUS_TONES: Record<TranslationStatus, string> = {
  completed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  draft: "bg-slate-100 text-slate-600 ring-slate-200",
  needs_review: "bg-amber-50 text-amber-700 ring-amber-200",
  missing: "bg-rose-50 text-rose-700 ring-rose-200",
};

export function translationCompleteness(statuses: string[]): number {
  if (!statuses.length) return 0;
  const done = statuses.filter((status) => status === "completed").length;
  return Math.round((done / statuses.length) * 100);
}
