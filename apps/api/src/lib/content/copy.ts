import { settingRepo } from "@api/lib/db";
import { cached } from "@api/core/cache";
import { COPY_TAG, type CopyOverrides } from "@eset/shared/content/copy";

export * from "@eset/shared/content/copy";

/** All text overrides, by section. Cached in memory; approving a text change refreshes it. */
export function getCopyOverrides(): Promise<CopyOverrides> {
  return cached([COPY_TAG], "copy.overrides", async () => {
    const rows = await (await settingRepo()).createQueryBuilder("s").where("s.key LIKE 'copy.%'").getMany();
    return Object.fromEntries(rows.map((r) => [r.key.slice(5), (r.value ?? {}) as CopyOverrides[string]]));
  });
}
