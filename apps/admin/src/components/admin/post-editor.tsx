import { ContentForm, SlugField, DeleteButton, ImagesField, LocalizedField, Section, SelectField, SwitchField, TextField, type WaitingChange } from "@/components/admin/form-kit";
import type { Post } from "@eset/shared/types/content";
import { POST_KINDS } from "@eset/shared/types/content";
import { deletePost, savePost } from "@/server/content-actions";

export const POST_KIND_LABELS: Record<(typeof POST_KINDS)[number], string> = {
  exhibition: "Exhibition",
  news: "News",
  harvest: "Harvest",
};

export function PostEditor({ post, uploads, waiting }: { post?: Post | null; uploads: boolean; waiting?: WaitingChange | null }) {
  const p = post;
  return (
    <ContentForm
      action={savePost}
      id={p?.id}
      listHref="/admin/journal"
      waiting={waiting}
      aside={
        <>
          <SwitchField name="published" label="Published" hint="Visible in the Journal" defaultChecked={p?.published ?? true} />
          <SelectField name="kind" label="Type" defaultValue={p?.kind ?? "news"} options={POST_KINDS.map((k) => ({ value: k, label: POST_KIND_LABELS[k] }))} />
          <TextField name="eventDate" label="Date" type="date" defaultValue={p?.eventDate ?? ""} />
          <TextField name="location" label="Location" defaultValue={p?.location ?? ""} placeholder="Dubai, UAE" />
          {p && <DeleteButton action={deletePost.bind(null, p.id)} what="post" />}
        </>
      }
    >
      <Section title="Article">
        <LocalizedField name="title" label="Title" value={p?.title} placeholder="World of Coffee, Dubai" />
        <SlugField from="title.en" defaultValue={p?.slug} path="/journal/" />
        <LocalizedField name="excerpt" label="Excerpt" value={p?.excerpt} multiline rows={2} hint="Short summary shown on lists" />
        <LocalizedField name="body" label="Body" value={p?.body} multiline rows={12} hint="The full text. English is required; other languages fall back to it." />
      </Section>

      <Section title="Images">
        <ImagesField name="cover" label="Cover" value={p?.cover ? [p.cover] : []} max={1} uploads={uploads} />
        <ImagesField name="gallery" label="Gallery" value={p?.gallery ?? []} max={12} uploads={uploads} hint="Optional photos shown under the article" />
      </Section>
    </ContentForm>
  );
}
