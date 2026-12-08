import type { Metadata } from "next";
import { LanguageGateway } from "@/components/entry/LanguageGateway";

export const metadata: Metadata = {
  title: "Zouchan Copper Industries | صنایع مس ذوچن",
  description:
    "Select your language — Persian, English or Turkish. Zouchan Copper Industries, producer of copper alloy sections.",
  robots: { index: true, follow: true },
};

export default function EntryPage() {
  return (
    <LanguageGateway
      title="به دنیای ذوچن خوش آمدید"
      subtitle="لطفاً زبان موردنظر خود را انتخاب کنید."
      hint="انتخاب شما برای مراجعات بعدی ذخیره می‌شود — your choice is saved for your next visit."
      chooseLabel="Choose language / انتخاب زبان / Dil seçin"
      company="Zouchan Copper Industries"
      location="Mashhad · Iran"
    />
  );
}
