"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function Banner({ ok, message }: { ok?: boolean; message?: string }) {
  if (!message) return null;
  return (
    <div
      className={cn(
        "mb-5 flex items-start gap-2.5 rounded-lg p-3.5 text-[12.5px]",
        ok ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-700"
      )}
      role="status"
    >
      {ok ? (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      ) : (
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      )}
      <span>{message}</span>
    </div>
  );
}

export function DeleteButton({ label = "Delete" }: { label?: string }) {
  return (
    <button
      type="submit"
      onClick={(event) => {
        if (!window.confirm("Delete this record? This cannot be undone.")) event.preventDefault();
      }}
      className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 px-2.5 py-1.5 text-[11.5px] font-medium text-rose-600 transition-colors hover:bg-rose-50"
    >
      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
      {label}
    </button>
  );
}

export function ImageSelect({
  name,
  label,
  defaultValue,
  options,
  hint,
  required,
}: {
  name: string;
  label: string;
  defaultValue?: string | null;
  options: { value: string; label: string; preview?: string }[];
  hint?: string;
  required?: boolean;
}) {
  const [value, setValue] = useState(defaultValue ?? "");
  const preview = options.find((option) => option.value === value)?.preview ?? value;

  return (
    <div>
      <label className="admin-label" htmlFor={`image-${name}`}>
        {label}
      </label>
      <div className="flex gap-3">
        <select
          id={`image-${name}`}
          name={name}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className="admin-input"
          required={required}
        >
          <option value="">— none —</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={preview}
            alt=""
            className="h-14 w-20 shrink-0 rounded-md border border-slate-200 object-cover"
          />
        ) : (
          <span className="h-14 w-20 shrink-0 rounded-md border border-dashed border-slate-300 bg-slate-50" />
        )}
      </div>
      {hint ? <p className="mt-1 text-[11px] text-slate-400">{hint}</p> : null}
    </div>
  );
}

export type SpecDraft = {
  group: string;
  label: string;
  symbol: string;
  minValue: string;
  maxValue: string;
  value: string;
  unit: string;
};

export function SpecEditor({ name, initial }: { name: string; initial: SpecDraft[] }) {
  const [rows, setRows] = useState<SpecDraft[]>(initial);

  function update(index: number, key: keyof SpecDraft, value: string) {
    setRows((current) => current.map((row, i) => (i === index ? { ...row, [key]: value } : row)));
  }

  return (
    <div>
      <input type="hidden" name={name} value={JSON.stringify(rows)} />
      <div className="flex items-center justify-between">
        <p className="admin-label mb-0">Specification rows</p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() =>
              setRows((current) => [
                ...current,
                { group: "chemical", label: "", symbol: "", minValue: "", maxValue: "", value: "", unit: "%" },
              ])
            }
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-2.5 py-1.5 text-[11.5px] font-medium text-slate-600 hover:border-navy hover:text-navy"
          >
            <Plus className="h-3.5 w-3.5" /> Chemical
          </button>
          <button
            type="button"
            onClick={() =>
              setRows((current) => [
                ...current,
                { group: "mechanical", label: "", symbol: "", minValue: "", maxValue: "", value: "", unit: "" },
              ])
            }
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-2.5 py-1.5 text-[11.5px] font-medium text-slate-600 hover:border-navy hover:text-navy"
          >
            <Plus className="h-3.5 w-3.5" /> Mechanical
          </button>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="mt-3 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-[11.5px] text-slate-500">
          No specification rows yet. Add rows only for values confirmed by the technical department — empty tables are
          hidden on the public site.
        </p>
      ) : (
        <div className="mt-3 space-y-2">
          {rows.map((row, index) => (
            <div key={index} className="grid gap-2 rounded-lg border border-slate-200 bg-white p-3 sm:grid-cols-12">
              <select
                value={row.group}
                onChange={(event) => update(index, "group", event.target.value)}
                className="admin-input sm:col-span-2"
                aria-label="Group"
              >
                <option value="chemical">Chemical</option>
                <option value="mechanical">Mechanical</option>
              </select>
              <input
                value={row.label}
                onChange={(event) => update(index, "label", event.target.value)}
                placeholder="Element / property"
                className="admin-input sm:col-span-3"
              />
              <input
                value={row.symbol}
                onChange={(event) => update(index, "symbol", event.target.value)}
                placeholder="Symbol"
                className="admin-input sm:col-span-1"
              />
              <input
                value={row.minValue}
                onChange={(event) => update(index, "minValue", event.target.value)}
                placeholder="Min"
                className="admin-input sm:col-span-1"
              />
              <input
                value={row.maxValue}
                onChange={(event) => update(index, "maxValue", event.target.value)}
                placeholder="Max"
                className="admin-input sm:col-span-1"
              />
              <input
                value={row.value}
                onChange={(event) => update(index, "value", event.target.value)}
                placeholder="Value"
                className="admin-input sm:col-span-1"
              />
              <input
                value={row.unit}
                onChange={(event) => update(index, "unit", event.target.value)}
                placeholder="Unit"
                className="admin-input sm:col-span-1"
              />
              <button
                type="button"
                onClick={() => setRows((current) => current.filter((_, i) => i !== index))}
                className="inline-flex items-center justify-center rounded-md border border-rose-200 text-rose-600 hover:bg-rose-50 sm:col-span-2"
                aria-label="Remove row"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
