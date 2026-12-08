import type { Dictionary } from "@/i18n/dictionaries/fa";

export type SpecRow = {
  id: string;
  group: string;
  label: string;
  symbol: string | null;
  minValue: number | null;
  maxValue: number | null;
  value: string | null;
  unit: string | null;
};

function cell(value: number | null): string {
  if (value === null || value === undefined) return "—";
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 4 }).format(value);
}

export function ProductSpecs({ specs, dict }: { specs: SpecRow[]; dict: Dictionary }) {
  const chemical = specs.filter((spec) => spec.group === "chemical");
  const mechanical = specs.filter((spec) => spec.group === "mechanical");

  return (
    <div className="space-y-8">
      {chemical.length ? (
        <div>
          <h3 className="text-[13px] font-semibold uppercase tracking-[0.16em] text-slate-500">
            {dict.products.detail.chemical}
          </h3>
          <div className="mt-3 overflow-x-auto rounded-card border border-slate-200">
            <table className="w-full min-w-[520px] text-sm">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-start font-semibold">{dict.products.detail.specTableElement}</th>
                  <th className="px-4 py-3 text-start font-semibold">{dict.products.detail.specTableSymbol}</th>
                  <th className="px-4 py-3 text-end font-semibold">{dict.products.detail.specTableMin}</th>
                  <th className="px-4 py-3 text-end font-semibold">{dict.products.detail.specTableMax}</th>
                  <th className="px-4 py-3 text-start font-semibold">{dict.products.detail.specTableUnit}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {chemical.map((spec) => (
                  <tr key={spec.id} className="transition-colors hover:bg-slate-50/60">
                    <td className="px-4 py-2.5 font-medium text-navy">{spec.label}</td>
                    <td className="px-4 py-2.5 text-slate-500" dir="ltr">{spec.symbol ?? "—"}</td>
                    <td className="px-4 py-2.5 text-end tabular-nums text-slate-600">{cell(spec.minValue)}</td>
                    <td className="px-4 py-2.5 text-end tabular-nums text-slate-600">{cell(spec.maxValue)}</td>
                    <td className="px-4 py-2.5 text-slate-500" dir="ltr">{spec.unit ?? "%"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {mechanical.length ? (
        <div>
          <h3 className="text-[13px] font-semibold uppercase tracking-[0.16em] text-slate-500">
            {dict.products.detail.mechanical}
          </h3>
          <div className="mt-3 overflow-x-auto rounded-card border border-slate-200">
            <table className="w-full min-w-[420px] text-sm">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-start font-semibold">{dict.products.detail.specTableElement}</th>
                  <th className="px-4 py-3 text-end font-semibold">{dict.products.detail.specTableValue}</th>
                  <th className="px-4 py-3 text-start font-semibold">{dict.products.detail.specTableUnit}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {mechanical.map((spec) => (
                  <tr key={spec.id} className="transition-colors hover:bg-slate-50/60">
                    <td className="px-4 py-2.5 font-medium text-navy">{spec.label}</td>
                    <td className="px-4 py-2.5 text-end tabular-nums text-slate-600">
                      {spec.value ?? cell(spec.minValue)}
                    </td>
                    <td className="px-4 py-2.5 text-slate-500" dir="ltr">{spec.unit ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
}
