"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { authorize } from "@/server/auth";
import { logAudit } from "@/server/audit";
import { settingGroupSchema } from "@/server/validation";
import { sanitizeLine, sanitizeText } from "@/server/security";
import { SETTINGS_KEYS, getSettings, type SettingsKey } from "@/lib/site";
import { locales } from "@/i18n/config";

function text(formData: FormData, key: string, max = 400): string {
  return sanitizeText(String(formData.get(key) ?? ""), max);
}

function line(formData: FormData, key: string, max = 200): string {
  return sanitizeLine(String(formData.get(key) ?? ""), max);
}

export async function saveSettingsAction(formData: FormData): Promise<void> {
  const user = await authorize("settings.manage");
  const groupRaw = String(formData.get("group") ?? "");
  if (!(SETTINGS_KEYS as readonly string[]).includes(groupRaw)) {
    redirect("/admin/settings?error=group");
  }
  const group = groupRaw as SettingsKey;
  const current = await getSettings();

  let value: Record<string, unknown>;

  if (group === "contact") {
    value = {
      phoneDisplay: line(formData, "phoneDisplay", 40),
      phoneDial: line(formData, "phoneDial", 40),
      email: line(formData, "email", 160),
      mapsQuery: line(formData, "mapsQuery", 300),
      address: Object.fromEntries(locales.map((locale) => [locale, line(formData, `address_${locale}`, 300)])),
      hours: Object.fromEntries(locales.map((locale) => [locale, line(formData, `hours_${locale}`, 200)])),
      social: {
        linkedin: line(formData, "social_linkedin", 300),
        instagram: line(formData, "social_instagram", 300),
        telegram: line(formData, "social_telegram", 300),
        whatsapp: line(formData, "social_whatsapp", 300),
      },
    };
  } else if (group === "company") {
    value = {
      registrationNumber: line(formData, "registrationNumber", 40),
      nationalId: line(formData, "nationalId", 40),
      foundedNote: line(formData, "foundedNote", 200),
      legalName: Object.fromEntries(locales.map((locale) => [locale, line(formData, `legalName_${locale}`, 200)])),
    };
  } else if (group === "features") {
    value = {
      quote: Boolean(formData.get("quote")),
      news: Boolean(formData.get("news")),
      gallery: Boolean(formData.get("gallery")),
      exhibitions: Boolean(formData.get("exhibitions")),
      faq: Boolean(formData.get("faq")),
      careers: Boolean(formData.get("careers")),
      cooperation: Boolean(formData.get("cooperation")),
    };
  } else if (group === "stats") {
    const items = [0, 1, 2, 3]
      .map((index) => ({
        label: Object.fromEntries(
          locales.map((locale) => [locale, line(formData, `stat_${index}_label_${locale}`, 80)])
        ),
        value: line(formData, `stat_${index}_value`, 20),
        suffix: line(formData, `stat_${index}_suffix`, 20),
      }))
      .filter((item) => item.value && item.label.en);
    value = { enabled: Boolean(formData.get("enabled")) && items.length > 0, items };
  } else if (group === "seo") {
    value = {
      googleSiteVerification: line(formData, "googleSiteVerification", 200),
      ogImage: line(formData, "ogImage", 300) || current.seo.ogImage,
    };
  } else {
    value = {
      salesEmail: line(formData, "salesEmail", 160),
      sendCustomerConfirmation: Boolean(formData.get("sendCustomerConfirmation")),
    };
  }

  const parsed = settingGroupSchema.safeParse({ key: group, value: JSON.stringify(value) });
  if (!parsed.success) redirect(`/admin/settings?group=${group}&error=payload`);

  await prisma.siteSetting.upsert({
    where: { key: group },
    update: { value: parsed.data.value, group },
    create: { key: group, value: parsed.data.value, group },
  });

  await logAudit({ userId: user.id, action: "settings_updated", entity: "siteSetting", entityId: group });
  revalidatePath("/", "layout");
  redirect(`/admin/settings?group=${group}&saved=1`);
}
