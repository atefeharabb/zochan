"use client";

import { useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Paperclip,
  Trash2,
} from "lucide-react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/fa";
import { Button, ButtonLink } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { quoteEndpoint } from "@/lib/forms-api";

type ProductOption = { id: string; slug: string; name: string };

type Values = {
  productId: string;
  productName: string;
  alloyGrade: string;
  requirements: string;
  shape: string;
  diameter: string;
  length: string;
  quantity: string;
  unit: string;
  fullName: string;
  company: string;
  email: string;
  phone: string;
  country: string;
  consent: boolean;
};

const SHAPES = ["round", "hexagonal", "square", "rectangular", "hollow", "wire", "custom"] as const;
const UNITS = ["kg", "ton", "meter", "piece"] as const;
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED = /\.(pdf|jpe?g|png|webp)$/i;

export function QuoteForm({
  locale,
  products,
  initialProductSlug,
  dict,
  contactHref,
}: {
  locale: Locale;
  products: ProductOption[];
  initialProductSlug?: string;
  dict: Dictionary;
  contactHref: string;
}) {
  const initialProduct = useMemo(
    () => products.find((product) => product.slug === initialProductSlug),
    [products, initialProductSlug]
  );

  const [step, setStep] = useState(0);
  const [values, setValues] = useState<Values>({
    productId: initialProduct?.id ?? "",
    productName: initialProduct?.name ?? "",
    alloyGrade: "",
    requirements: "",
    shape: "",
    diameter: "",
    length: "",
    quantity: "",
    unit: "kg",
    fullName: "",
    company: "",
    email: "",
    phone: "",
    country: "",
    consent: false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [tracking, setTracking] = useState("");
  const [serverError, setServerError] = useState("");
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const steps = [
    dict.quote.steps.product,
    dict.quote.steps.alloy,
    dict.quote.steps.technical,
    dict.quote.steps.shape,
    dict.quote.steps.dimensions,
    dict.quote.steps.quantity,
    dict.quote.steps.buyer,
    dict.quote.steps.company,
    dict.quote.steps.attachment,
    dict.quote.steps.review,
  ];

  function update<K extends keyof Values>(key: K, value: Values[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key as string]) return current;
      const next = { ...current };
      delete next[key as string];
      return next;
    });
  }

  function validateStep(index: number): boolean {
    const next: Record<string, string> = {};
    const required = dict.forms.required;

    if (index === 0 && !values.productName.trim()) next.productName = required;
    if (index === 5 && !values.quantity.trim()) next.quantity = required;
    if (index === 6) {
      if (values.fullName.trim().length < 2) next.fullName = required;
      if (values.company.trim().length < 2) next.company = required;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email)) next.email = dict.forms.invalidEmail;
      if (values.phone.trim().length < 5) next.phone = dict.forms.invalidPhone;
    }
    if (index === 7 && values.country.trim().length < 2) next.country = required;
    if (index === 9 && !values.consent) next.consent = dict.forms.consentRequired;

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function goNext() {
    if (!validateStep(step)) return;
    setStep((current) => Math.min(steps.length - 1, current + 1));
  }

  function goBack() {
    setErrors({});
    setStep((current) => Math.max(0, current - 1));
  }

  function onFileChange(selected: File | null) {
    setFileError("");
    if (!selected) {
      setFile(null);
      return;
    }
    if (selected.size > MAX_FILE_BYTES) {
      setFileError(dict.forms.fileTooLarge);
      setFile(null);
      if (fileRef.current) fileRef.current.value = "";
      return;
    }
    if (!ALLOWED.test(selected.name)) {
      setFileError(dict.forms.fileType);
      setFile(null);
      if (fileRef.current) fileRef.current.value = "";
      return;
    }
    setFile(selected);
  }

  async function submit() {
    if (!validateStep(9)) return;
    setStatus("submitting");
    setServerError("");

    const form = new FormData();
    form.set("locale", locale);
    form.set("productId", values.productId);
    form.set("productName", values.productName);
    form.set("alloyGrade", values.alloyGrade);
    form.set("shape", values.shape);
    form.set("diameter", values.diameter);
    form.set("length", values.length);
    form.set("quantity", values.quantity);
    form.set("unit", values.unit);
    form.set("requirements", values.requirements);
    form.set("fullName", values.fullName);
    form.set("company", values.company);
    form.set("email", values.email);
    form.set("phone", values.phone);
    form.set("country", values.country);
    form.set("consent", String(values.consent));
    if (file) form.set("attachments", file);

    try {
      const response = await fetch(quoteEndpoint(), { method: "POST", body: form });
      const result = (await response.json()) as { ok: boolean; error?: string; trackingCode?: string };
      if (!response.ok || !result.ok) {
        setServerError(
          result.error === "rate_limited"
            ? dict.forms.rateLimited
            : result.error === "file_too_large"
              ? dict.forms.fileTooLarge
              : result.error === "file_type"
                ? dict.forms.fileType
                : dict.quote.errorTitle
        );
        setStatus("error");
        return;
      }
      setTracking(result.trackingCode ?? "");
      setStatus("success");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setServerError(dict.forms.generic);
      setStatus("error");
    }
  }

  if (status === "success") {
    return (
      <div className="rounded-panel border border-emerald-200 bg-white p-7 shadow-panel sm:p-9">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </span>
        <h2 className="mt-5 text-2xl font-semibold text-navy">{dict.quote.successTitle}</h2>
        <p className="mt-2 max-w-lg text-[14px] leading-relaxed text-slate-600">{dict.quote.successBody}</p>

        <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-slate-500">
            {dict.quote.trackingLabel}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <code className="font-mono text-xl tracking-[0.18em] text-navy" dir="ltr">
              {tracking}
            </code>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(tracking);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                } catch {
                  setCopied(false);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[11.5px] font-medium text-slate-600 hover:border-navy hover:text-navy"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? dict.actions.copied : dict.actions.copy}
            </button>
          </div>
        </div>

        <div className="mt-7 flex flex-wrap gap-3">
          <ButtonLink href={`/${locale}/products`} variant="outline">
            {dict.actions.viewProducts}
          </ButtonLink>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setStatus("idle");
              setStep(0);
              setValues({
                productId: "",
                productName: "",
                alloyGrade: "",
                requirements: "",
                shape: "",
                diameter: "",
                length: "",
                quantity: "",
                unit: "kg",
                fullName: "",
                company: "",
                email: "",
                phone: "",
                country: "",
                consent: false,
              });
              setFile(null);
              setTracking("");
            }}
          >
            {dict.quote.newRequest}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <aside className="lg:col-span-4">
        <div className="rounded-panel border border-slate-200 bg-slate-50 p-5">
          <div className="flex items-center justify-between">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-slate-500">
              {dict.quote.stepOf} {step + 1} {dict.quote.of} {steps.length}
            </p>
            <span className="font-mono text-[10px] text-slate-400">
              {Math.round(((step + 1) / steps.length) * 100)}%
            </span>
          </div>
          <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-copper-500 transition-[width] duration-500 ease-industrial"
              style={{ width: `${((step + 1) / steps.length) * 100}%` }}
            />
          </div>

          <ol className="mt-5 hidden space-y-1 lg:block">
            {steps.map((label, index) => {
              const done = index < step;
              const active = index === step;
              return (
                <li key={label}>
                  <button
                    type="button"
                    onClick={() => {
                      if (index <= step) setStep(index);
                    }}
                    disabled={index > step}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-start text-[12.5px] transition-colors",
                      active && "bg-white font-semibold text-navy shadow-sm",
                      done && "text-slate-500 hover:bg-white/60",
                      !active && !done && "text-slate-400"
                    )}
                  >
                    <span
                      className={cn(
                        "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[9.5px] font-semibold",
                        done && "border-emerald-500 bg-emerald-500 text-white",
                        active && "border-copper-500 bg-copper-500 text-white",
                        !done && !active && "border-slate-300 text-slate-400"
                      )}
                    >
                      {done ? <Check className="h-3 w-3" /> : String(index + 1).padStart(2, "0")}
                    </span>
                    {label}
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="mt-4 rounded-panel border border-slate-200 bg-white p-5">
          <p className="text-[12px] leading-relaxed text-slate-500">{dict.quote.lead}</p>
          <ButtonLink href={contactHref} variant="ghost" size="sm" className="mt-3 px-0 hover:bg-transparent">
            {dict.actions.getInTouch}
            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </ButtonLink>
        </div>
      </aside>

      <div className="lg:col-span-8">
        <div className="rounded-panel border border-slate-200 bg-white p-5 shadow-panel sm:p-7">
          <div className="mb-6 flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <h2 className="text-[17px] font-semibold text-navy">{steps[step]}</h2>
            <span className="text-[11px] uppercase tracking-[0.16em] text-slate-400">
              {dict.quote.stepOf} {step + 1} / {steps.length}
            </span>
          </div>

          {step === 0 ? (
            <div className="space-y-4">
              <label className="field-label" htmlFor="quote-product">
                {dict.quote.fields.product}
              </label>
              <select
                id="quote-product"
                className="field"
                value={values.productId}
                onChange={(event) => {
                  const selected = products.find((product) => product.id === event.target.value);
                  setValues((current) => ({
                    ...current,
                    productId: selected?.id ?? "",
                    productName: selected?.name ?? "",
                  }));
                  setErrors({});
                }}
              >
                <option value="">{dict.quote.fields.productOther}</option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name}
                  </option>
                ))}
              </select>

              {!values.productId ? (
                <div>
                  <label className="field-label" htmlFor="quote-product-name">
                    {dict.quote.summaryProduct}
                  </label>
                  <input
                    id="quote-product-name"
                    className="field"
                    value={values.productName}
                    onChange={(event) => update("productName", event.target.value)}
                    placeholder={dict.quote.fields.productOther}
                    aria-invalid={!!errors.productName}
                  />
                  {errors.productName ? <p className="field-error">{errors.productName}</p> : null}
                </div>
              ) : null}
            </div>
          ) : null}

          {step === 1 ? (
            <FieldWrap id="quote-alloy" label={dict.quote.fields.alloy} optionalLabel={dict.quote.optional}>
              <input
                id="quote-alloy"
                className="field"
                dir="ltr"
                value={values.alloyGrade}
                onChange={(event) => update("alloyGrade", event.target.value)}
                placeholder="CuZn39Pb3, CuSn8, CuAl10Fe5Ni5…"
              />
            </FieldWrap>
          ) : null}

          {step === 2 ? (
            <FieldWrap id="quote-requirements" label={dict.quote.fields.requirements} optionalLabel={dict.quote.optional}>
              <textarea
                id="quote-requirements"
                rows={6}
                className="field resize-y"
                value={values.requirements}
                onChange={(event) => update("requirements", event.target.value)}
                placeholder={dict.quote.fields.requirementsPlaceholder}
              />
            </FieldWrap>
          ) : null}

          {step === 3 ? (
            <fieldset>
              <legend className="field-label">{dict.quote.fields.shape}</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {SHAPES.map((shape) => (
                  <label
                    key={shape}
                    className={cn(
                      "flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-[13px] transition-colors",
                      values.shape === shape
                        ? "border-navy bg-navy text-white"
                        : "border-slate-300 bg-white text-slate-600 hover:border-slate-400"
                    )}
                  >
                    <input
                      type="radio"
                      name="shape"
                      value={shape}
                      checked={values.shape === shape}
                      onChange={() => update("shape", shape)}
                      className="sr-only"
                    />
                    {dict.quote.shapes[shape]}
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}

          {step === 4 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <FieldWrap id="quote-diameter" label={dict.quote.fields.diameter} optionalLabel={dict.quote.optional}>
                <input
                  id="quote-diameter"
                  className="field"
                  dir="ltr"
                  inputMode="decimal"
                  value={values.diameter}
                  onChange={(event) => update("diameter", event.target.value)}
                />
              </FieldWrap>
              <FieldWrap id="quote-length" label={dict.quote.fields.length} optionalLabel={dict.quote.optional}>
                <input
                  id="quote-length"
                  className="field"
                  dir="ltr"
                  inputMode="decimal"
                  value={values.length}
                  onChange={(event) => update("length", event.target.value)}
                />
              </FieldWrap>
            </div>
          ) : null}

          {step === 5 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <FieldWrap id="quote-quantity" label={dict.quote.fields.quantity}>
                <input
                  id="quote-quantity"
                  className="field"
                  dir="ltr"
                  inputMode="decimal"
                  value={values.quantity}
                  onChange={(event) => update("quantity", event.target.value)}
                  aria-invalid={!!errors.quantity}
                />
                {errors.quantity ? <p className="field-error">{errors.quantity}</p> : null}
              </FieldWrap>
              <div>
                <label className="field-label" htmlFor="quote-unit">
                  {dict.quote.fields.unit}
                </label>
                <select
                  id="quote-unit"
                  className="field"
                  value={values.unit}
                  onChange={(event) => update("unit", event.target.value)}
                >
                  {UNITS.map((unit) => (
                    <option key={unit} value={unit}>
                      {dict.quote.units[unit]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : null}

          {step === 6 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <FieldWrap id="quote-name" label={dict.quote.fields.fullName} error={errors.fullName}>
                <input
                  id="quote-name"
                  className="field"
                  autoComplete="name"
                  value={values.fullName}
                  onChange={(event) => update("fullName", event.target.value)}
                />
              </FieldWrap>
              <FieldWrap id="quote-company" label={dict.quote.fields.companyName} error={errors.company}>
                <input
                  id="quote-company"
                  className="field"
                  autoComplete="organization"
                  value={values.company}
                  onChange={(event) => update("company", event.target.value)}
                />
              </FieldWrap>
              <FieldWrap id="quote-email" label={dict.quote.fields.email} error={errors.email}>
                <input
                  id="quote-email"
                  type="email"
                  dir="ltr"
                  autoComplete="email"
                  className="field"
                  value={values.email}
                  onChange={(event) => update("email", event.target.value)}
                />
              </FieldWrap>
              <FieldWrap id="quote-phone" label={dict.quote.fields.phone} error={errors.phone}>
                <input
                  id="quote-phone"
                  type="tel"
                  dir="ltr"
                  autoComplete="tel"
                  className="field"
                  value={values.phone}
                  onChange={(event) => update("phone", event.target.value)}
                />
              </FieldWrap>
            </div>
          ) : null}

          {step === 7 ? (
            <FieldWrap id="quote-country" label={dict.quote.fields.country} error={errors.country}>
              <input
                id="quote-country"
                className="field"
                autoComplete="country-name"
                list="quote-countries"
                value={values.country}
                onChange={(event) => update("country", event.target.value)}
              />
              <datalist id="quote-countries">
                {["Iran", "United Arab Emirates", "Türkiye", "Iraq", "Oman", "Qatar", "Saudi Arabia", "Germany", "Italy", "India", "China"].map(
                  (country) => (
                    <option key={country} value={country} />
                  )
                )}
              </datalist>
            </FieldWrap>
          ) : null}

          {step === 8 ? (
            <div>
              <p className="field-label">{dict.quote.fields.attachment}</p>
              <label
                htmlFor="quote-file"
                className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-center transition-colors hover:border-industrial-400 hover:bg-industrial-50/40"
              >
                <Paperclip className="h-5 w-5 text-slate-400" aria-hidden="true" />
                <span className="text-[13px] font-medium text-navy">
                  {file ? file.name : dict.quote.fields.attachment}
                </span>
                <span className="text-[11.5px] text-slate-500">{dict.quote.fields.attachmentHint}</span>
                <input
                  ref={fileRef}
                  id="quote-file"
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  className="sr-only"
                  onChange={(event) => onFileChange(event.target.files?.[0] ?? null)}
                />
              </label>
              {file ? (
                <button
                  type="button"
                  onClick={() => {
                    setFile(null);
                    if (fileRef.current) fileRef.current.value = "";
                  }}
                  className="mt-2 inline-flex items-center gap-1.5 text-[12px] font-medium text-rose-600 hover:underline"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {dict.quote.fields.removeFile}
                </button>
              ) : null}
              {fileError ? <p className="field-error">{fileError}</p> : null}
            </div>
          ) : null}

          {step === 9 ? (
            <div>
              <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                {[
                  [dict.quote.summaryProduct, values.productName],
                  [dict.quote.summaryAlloy, values.alloyGrade],
                  [dict.quote.fields.shape, values.shape ? dict.quote.shapes[values.shape as (typeof SHAPES)[number]] : ""],
                  [
                    dict.quote.summaryDimensions,
                    [values.diameter, values.length].filter(Boolean).join(" × ") + (values.diameter ? " mm" : ""),
                  ],
                  [
                    dict.quote.summaryQuantity,
                    [values.quantity, values.unit ? dict.quote.units[values.unit as (typeof UNITS)[number]] : ""]
                      .filter(Boolean)
                      .join(" "),
                  ],
                  [dict.quote.summaryBuyer, values.fullName],
                  [dict.quote.fields.companyName, values.company],
                  [dict.quote.fields.email, values.email],
                  [dict.quote.fields.phone, values.phone],
                  [dict.quote.fields.country, values.country],
                  [dict.quote.fields.attachment, file?.name ?? ""],
                ].map(([label, value]) => (
                  <div key={label} className="flex flex-wrap items-baseline justify-between gap-2 px-4 py-2.5">
                    <dt className="text-[11.5px] uppercase tracking-[0.12em] text-slate-400">{label}</dt>
                    <dd className="text-[13px] font-medium text-navy" dir="auto">
                      {value || "—"}
                    </dd>
                  </div>
                ))}
              </dl>

              <label className="mt-4 flex items-start gap-2.5 text-[12px] leading-relaxed text-slate-500">
                <input
                  type="checkbox"
                  checked={values.consent}
                  onChange={(event) => update("consent", event.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-industrial-600 focus:ring-industrial-500"
                />
                <span>
                  {dict.quote.fields.consent}
                  {errors.consent ? <span className="mt-1 block text-rose-600">{errors.consent}</span> : null}
                </span>
              </label>
            </div>
          ) : null}

          {serverError ? (
            <p role="alert" className="mt-5 flex items-start gap-2 rounded-lg bg-rose-50 p-3 text-[12.5px] text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                <strong className="block font-semibold">{dict.quote.errorTitle}</strong>
                {serverError}
              </span>
            </p>
          ) : null}

          <div className="mt-7 flex items-center justify-between gap-3 border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={goBack}
              disabled={step === 0 || status === "submitting"}
              className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-navy disabled:opacity-40"
            >
              <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              {dict.actions.previous}
            </button>

            {step < steps.length - 1 ? (
              <Button type="button" onClick={goNext} variant="primary">
                {dict.actions.next}
                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </Button>
            ) : (
              <Button type="button" onClick={submit} variant="copper" disabled={status === "submitting"}>
                {status === "submitting" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    {dict.actions.sending}
                  </>
                ) : (
                  <>
                    {dict.quote.submit}
                    <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function FieldWrap({
  id,
  label,
  optionalLabel,
  error,
  children,
}: {
  id: string;
  label: string;
  optionalLabel?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
        {optionalLabel ? <span className="ms-1.5 text-[10.5px] font-normal text-slate-400">({optionalLabel})</span> : null}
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
