import { ArrowRight, Mail } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";

export function CtaBand({
  title,
  body,
  primaryLabel,
  primaryHref,
  secondaryLabel,
  secondaryHref,
}: {
  title: string;
  body: string;
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel?: string;
  secondaryHref?: string;
}) {
  return (
    <section className="relative overflow-hidden bg-navy py-16 sm:py-20">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_120%_at_100%_0%,rgba(249,115,22,0.22),transparent_55%),radial-gradient(70%_100%_at_0%_100%,rgba(37,99,235,0.25),transparent_60%)]"
        aria-hidden="true"
      />
      <div className="pointer-events-none absolute inset-0 hex-pattern opacity-[0.08]" aria-hidden="true" />

      <div className="shell relative">
        <Reveal>
          <div className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <p className="eyebrow eyebrow-light">
                <span className="sr-only">—</span>
                Zouchan
              </p>
              <h2 className="display mt-4 text-display-md text-white">{title}</h2>
              <p className="mt-4 max-w-xl text-[14.5px] leading-[1.85] text-slate-300">{body}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <ButtonLink href={primaryHref} variant="copper" size="lg">
                {primaryLabel}
                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </ButtonLink>
              {secondaryLabel && secondaryHref ? (
                <ButtonLink href={secondaryHref} variant="light" size="lg">
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  {secondaryLabel}
                </ButtonLink>
              ) : null}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
