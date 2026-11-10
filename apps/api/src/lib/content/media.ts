import { settingRepo } from "@api/lib/db";
import { cached } from "@api/core/cache";
import { MEDIA_TAG, resolveMedia, resolveMediaLists, type Media, type StoredMedia } from "@eset/shared/content/media";

export * from "@eset/shared/content/media";

function stored(): Promise<StoredMedia> {
  return cached([MEDIA_TAG], "media.stored", async () => {
    const row = await (await settingRepo()).findOneBy({ key: "media" });
    return (row?.value ?? {}) as StoredMedia;
  });
}

/** URL for every single-photo/video slot. Cached in memory; approving a change refreshes it. */
export async function getMedia(): Promise<Media> {
  return resolveMedia(await stored());
}

/** Photos of every list slot, in order. */
export async function getMediaLists(): Promise<Record<string, string[]>> {
  return resolveMediaLists(await stored());
}
