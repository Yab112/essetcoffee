import { settingRepo } from "@api/lib/db";
import { cached } from "@api/core/cache";
import { BRAND_TAG, DEFAULT_BRAND, type Brand } from "@eset/shared/content/brand";

export * from "@eset/shared/content/brand";

export function getBrand(): Promise<Brand> {
  return cached([BRAND_TAG], "brand", async () => {
    const row = await (await settingRepo()).findOneBy({ key: "brand" });
    const v = (row?.value ?? {}) as Partial<Brand>;
    return v.logo ? { ...DEFAULT_BRAND, ...v } : DEFAULT_BRAND;
  });
}
