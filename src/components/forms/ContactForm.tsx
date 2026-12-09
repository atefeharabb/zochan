"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Send } from "lucide-react";
import type { Locale } from "@/i18n/config";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { contactEndpoint } from "@/lib/forms-api";

type Type = "contact" | "cooperation" | "agency" | "career";

type Labels = {
  name: string;
  company: string;
  email: string;
  phone: string;
  country: string;
  subject: string;
  message: string;
  consent: string;
  type: string;
  submit: string;
  sending: string;
  successTitle: string;
  successBody: string;
  errorTitle: string;
  errors: {
    required: string;
    invalidEmail: string;
    tooShort: string;
    consent: string;
    generic: string;
    rateLimited: string;
  };
  types: Record<Type, string>;
};

type Errors = Partial<Record<"name" | "email" | "subject" | "message" | "consent" | "form", string>>;

export function ContactForm({
  locale,
  type: initialType = "contact",
  labels,
  showTypeSelect = false,
  compact = false,
}: {
  locale: Locale;
  type?: Type;
  labels: Labels;
  showTypeSelect?: boolean;
  compact?: boolean;
}) {
  const [type, setType] = useState<Type>(initialType);
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [errors, setErrors] = useState<Errors>({});
  const [serverMessage, setServerMessage] = useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const values = {
      name: String(data.get("name") ?? "").trim(),
      company: String(data.get("company") ?? "").trim(),
      email: String(data.get("email") ?? "").trim(),
      phone: String(data.get("phone") ?? "").trim(),
      country: String(data.get("country") ?? "").trim(),
      subject: String(data.get("subject") ?? "").trim(),
      message: String(data.get("message") ?? "").trim(),
      consent: data.get("consent"),
    };

    const next: Errors = {};
    if (values.name.length < 2) next.name = labels.errors.required;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email)) next.email = labels.errors.invalidEmail;
    if (values.subject.length < 2) next.subject = labels.errors.required;
    if (values.message.length < 10) next.message = labels.errors.tooShort;
    if (!values.consent) next.consent = labels.errors.consent;

    setErrors(next);
    if (Object.keys(next).length) return;

    setStatus("submitting");
    try {
      const response = await fetch(contactEndpoint(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, consent: true, locale, type }),
      });
      const result = (await response.json()) as { ok: boolean; error?: string };
      if (!response.ok || !result.ok) {
        if (result.error === "rate_limited") {
          setServerMessage(labels.errors.rateLimited);
        } else {
          setServerMessage(labels.errors.generic);
        }
        setStatus("error");
        return;
      }
      setStatus("success");
      form.reset();
    } catch {
      setServerMessage(labels.errors.generic);
      setStatus("error");
    }
  }

  if (status === "success") {
    return (
      <div className="rounded-panel border border-emerald-200 bg-emerald-50 p-7">
        <CheckCircle2 className="h-7 w-7 text-emerald-600" aria-hidden="true" />
        <h3 className="mt-3 text-lg font-semibold text-emerald-900">{labels.successTitle}</h3>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-emerald-800/90">{labels.successBody}</p>
        <button
          type="button"
          onClick={() => setStatus("idle")}
          className="mt-4 text-[12.5px] font-semibold text-emerald-800 underline decoration-emerald-400 underline-offset-4"
        >
          {labels.submit}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className={cn("space-y-4", compact && "space-y-3.5")}>
      {showTypeSelect ? (
        <div>
          <label htmlFor="contact-type" className="field-label">
            {labels.type}
          </label>
          <select
            id="contact-type"
            name="type"
            value={type}
            onChange={(event) => setType(event.target.value as Type)}
            className="field"
          >
            {(["contact", "cooperation", "agency", "career"] as Type[]).map((option) => (
              <option key={option} value={option}>
                {labels.types[option]}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="cf-name" label={labels.name} error={errors.name} required>
          <input id="cf-name" name="name" autoComplete="name" className="field" aria-invalid={!!errors.name} />
        </Field>
        <Field id="cf-company" label={labels.company}>
          <input id="cf-company" name="company" autoComplete="organization" className="field" />
        </Field>
        <Field id="cf-email" label={labels.email} error={errors.email} required>
          <input
            id="cf-email"
            name="email"
            type="email"
            dir="ltr"
            autoComplete="email"
            className="field"
            aria-invalid={!!errors.email}
          />
        </Field>
        <Field id="cf-phone" label={labels.phone}>
          <input id="cf-phone" name="phone" type="tel" dir="ltr" autoComplete="tel" className="field" />
        </Field>
        <Field id="cf-country" label={labels.country}>
          <input id="cf-country" name="country" autoComplete="country-name" className="field" />
        </Field>
        <Field id="cf-subject" label={labels.subject} error={errors.subject} required>
          <input id="cf-subject" name="subject" className="field" aria-invalid={!!errors.subject} />
        </Field>
      </div>

      <Field id="cf-message" label={labels.message} error={errors.message} required>
        <textarea id="cf-message" name="message" rows={5} className="field resize-y" aria-invalid={!!errors.message} />
      </Field>

      <label className="flex items-start gap-2.5 text-[12px] leading-relaxed text-slate-500">
        <input
          type="checkbox"
          name="consent"
          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-industrial-600 focus:ring-industrial-500"
          aria-invalid={!!errors.consent}
        />
        <span>
          {labels.consent}
          {errors.consent ? <span className="mt-1 block text-rose-600">{errors.consent}</span> : null}
        </span>
      </label>

      {status === "error" ? (
        <p role="alert" className="flex items-start gap-2 rounded-lg bg-rose-50 p-3 text-[12.5px] text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            <strong className="block font-semibold">{labels.errorTitle}</strong>
            {serverMessage}
          </span>
        </p>
      ) : null}

      <Button type="submit" variant="primary" size="lg" disabled={status === "submitting"} className="w-full sm:w-auto">
        {status === "submitting" ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            {labels.sending}
          </>
        ) : (
          <>
            <Send className="h-4 w-4" aria-hidden="true" />
            {labels.submit}
          </>
        )}
      </Button>
    </form>
  );
}

function Field({
  id,
  label,
  error,
  required,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
        {required ? <span className="ms-1 text-copper-600">*</span> : null}
      </label>
      {children}
      {error ? (
        <p className="field-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
