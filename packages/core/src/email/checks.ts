import { BLOCK_LABELS, type Block } from "./blocks";
import { describeLink, type LinkOptions } from "./links";
import { richIsEmpty, richLinks } from "./rich";

// "Check before sending": problems in plain words, each pointing at the
// block it is about, so a click in the list selects that block.

export type Check = { level: "problem" | "tip" | "ok"; text: string; block?: number };

/** Gmail cuts emails off after about 102 KB of HTML ("[Message clipped]"). */
const CLIP_BYTES = 100_000;

export function checkEmail(input: { subject: string; preheader: string; blocks: Block[]; html: string; audience: number | null }, links: LinkOptions): Check[] {
  const out: Check[] = [];
  const subject = input.subject.trim();
  if (!subject) out.push({ level: "problem", text: "There is no subject line yet. Click “Subject” above the email to write one." });
  else {
    if (subject.length > 70) out.push({ level: "tip", text: `The subject is ${subject.length} characters. Phones show about 40 to 50; put the important words first.` });
    const shouty = subject.split(/\s+/).filter((w) => w.length > 3 && /^[A-Z\d\W]+$/.test(w) && /[A-Z]/.test(w));
    if (shouty.length) out.push({ level: "tip", text: `Avoid capital letters for whole words (${shouty.slice(0, 3).join(", ")}). They look like shouting and spam filters dislike them.` });
    if (/!{2,}|\$\$|free!/i.test(subject)) out.push({ level: "tip", text: "Several exclamation marks or words like “FREE!” make spam filters suspicious." });
  }
  if (!input.preheader.trim()) out.push({ level: "tip", text: "Add preview text: the short grey line shown after the subject in the inbox." });
  if (!input.blocks.length) out.push({ level: "problem", text: "The email is empty. Add something with the “+” button." });

  input.blocks.forEach((b, i) => {
    const name = BLOCK_LABELS[b.type].label;
    const link = (url: string, what: string, required: boolean) => {
      if (!url.trim()) {
        if (required) out.push({ level: "problem", text: `${what} has no link. Choose where it should go.`, block: i });
        return;
      }
      const d = describeLink(links, url);
      if (d.broken) out.push({ level: "problem", text: `${what}: ${d.text.toLowerCase()}.`, block: i });
    };
    switch (b.type) {
      case "heading":
        if (!b.text.trim()) out.push({ level: "problem", text: "A heading is empty. Type in it or delete it.", block: i });
        break;
      case "text":
        if (richIsEmpty(b.text)) out.push({ level: "problem", text: "A text block is empty. Type in it or delete it.", block: i });
        for (const l of richLinks(b.text)) link(l.href, `The link on “${l.text.slice(0, 40)}”`, false);
        break;
      case "image":
        if (!b.src) out.push({ level: "problem", text: "A photo block has no photo yet.", block: i });
        else if (!b.alt.trim()) out.push({ level: "problem", text: "A photo has no description. Describe it in a few words for people whose email hides pictures.", block: i });
        link(b.href, "The photo", false);
        break;
      case "button":
        if (!b.label.trim()) out.push({ level: "problem", text: "A button has no words on it.", block: i });
        link(b.url, `The “${b.label || "button"}” button`, true);
        break;
      case "coffee":
        if (!b.title.trim()) out.push({ level: "problem", text: "A coffee lot card has no lot chosen yet.", block: i });
        if (b.image && !b.title.trim()) out.push({ level: "problem", text: "A lot photo has no description.", block: i });
        if (b.cta.trim()) link(b.url, `The “${b.cta}” link on the lot card`, true);
        break;
      case "columns":
        if (b.image && !b.alt.trim()) out.push({ level: "problem", text: "The photo beside the text has no description.", block: i });
        if (!b.image) out.push({ level: "problem", text: "A “Photo and text” block has no photo yet.", block: i });
        if (b.label.trim()) link(b.url, `The “${b.label}” button`, true);
        for (const l of richLinks(b.text)) link(l.href, `The link on “${l.text.slice(0, 40)}”`, false);
        break;
      case "lots":
        if (!b.rows.length) out.push({ level: "problem", text: "The lots table has no lots. Tick some in the settings on the right.", block: i });
        if (b.label.trim()) link(b.url, `The “${b.label}” button under the table`, true);
        break;
      case "event":
        if (!b.name.trim()) out.push({ level: "problem", text: "The event has no name.", block: i });
        if (!b.dates.trim()) out.push({ level: "tip", text: "The event has no dates.", block: i });
        if (b.label.trim()) link(b.url, `The “${b.label}” button`, true);
        break;
      case "signature":
        if (!b.name.trim()) out.push({ level: "problem", text: "The contact person has no name.", block: i });
        break;
      case "video":
        if (!b.url) out.push({ level: "problem", text: "The video block has no video link.", block: i });
        else if (!b.image) out.push({ level: "problem", text: "The video has no picture to show.", block: i });
        link(b.url, "The video", false);
        break;
      case "quote":
        if (!b.text.trim()) out.push({ level: "problem", text: "A quote is empty.", block: i });
        break;
      case "facts":
        if (!b.items.some((x) => x.value.trim())) out.push({ level: "problem", text: `${name} has no numbers yet.`, block: i });
        break;
      default:
        break;
    }
  });

  const bytes = new TextEncoder().encode(input.html).length;
  if (bytes > CLIP_BYTES) out.push({ level: "problem", text: "The email is too long: Gmail would cut it off with “Message clipped”. Remove some blocks or split it into two emails." });
  else if (input.blocks.length > 30) out.push({ level: "tip", text: "This is a long email. Shorter emails get more replies." });
  if (input.audience === 0) out.push({ level: "problem", text: "Nobody is in the chosen groups yet. Pick other groups under “Who gets it”." });

  out.push({ level: "ok", text: "An unsubscribe link and our address are always added at the bottom." });
  return out;
}
