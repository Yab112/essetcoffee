import { ContentForm, DeleteButton, ImagesField, LocalizedField, Section, SwitchField, TextField, type WaitingChange } from "@/components/admin/form-kit";
import type { TeamMember } from "@eset/shared/types/content";
import { deleteTeamMember, saveTeamMember } from "@/server/content-actions";

export function TeamEditor({ member, uploads, waiting }: { member?: TeamMember | null; uploads: boolean; waiting?: WaitingChange | null }) {
  const m = member;
  return (
    <ContentForm
      action={saveTeamMember}
      id={m?.id}
      listHref="/admin/team"
      waiting={waiting}
      aside={
        <>
          <SwitchField name="published" label="Published" hint="Shown on the About page" defaultChecked={m?.published ?? true} />
          <TextField name="sortOrder" label="Sort order" type="number" defaultValue={m?.sortOrder ?? 0} hint="Lower numbers come first" />
          {m && <DeleteButton action={deleteTeamMember.bind(null, m.id)} what="team member" />}
        </>
      }
    >
      <Section title="Person">
        <TextField name="name" label="Name" defaultValue={m?.name} placeholder="Esete Barega" />
        <LocalizedField name="role" label="Role" value={m?.role} placeholder="Export Manager" />
        <LocalizedField name="bio" label="Bio" value={m?.bio} multiline rows={5} />
      </Section>

      <Section title="Contact" description="Optional. Shown so buyers know who to talk to.">
        <TextField name="markets" label="Markets" defaultValue={m?.markets ?? ""} placeholder="Middle East, China" />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField name="email" label="Email" type="email" defaultValue={m?.email ?? ""} />
          <TextField name="phone" label="Phone" type="tel" defaultValue={m?.phone ?? ""} />
        </div>
      </Section>

      <Section title="Photo">
        <ImagesField name="photo" label="Portrait" value={m?.photo ? [m.photo] : []} max={1} uploads={uploads} />
      </Section>
    </ContentForm>
  );
}
