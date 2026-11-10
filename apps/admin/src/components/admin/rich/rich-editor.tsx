"use client";

import { EditorContent, Extension, Node, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Placeholder } from "@tiptap/extensions";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Bold, Italic, Link2, List, UserRound, Building2, Unlink } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { LinkOptions } from "@eset/shared/email/links";
import { inlineToLine, lineToInline, MERGE_LABELS, sanitizeRich, type MergeField, type RichDoc, type RichInline } from "@eset/shared/email/rich";
import { cn } from "@/lib/utils";
import { LinkPicker, LinkSummary } from "./link-picker";

// One editor for every piece of text staff write: emails and website copy.
// Type straight into it; select words for a small toolbar (bold, italic,
// link, list, and "their name"). No markup is ever shown.
//
// "rich" edits a RichDoc (paragraphs, lists, marks, links).
// "line" edits one line of plain text (headings, button labels, subjects);
// the reader's name is kept as {{first_name|friend}} in the stored string.

const MergeTag = Node.create({
  name: "mergeTag",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,
  addAttributes() {
    return { field: { default: "first_name" }, fallback: { default: "friend" } };
  },
  parseHTML() {
    return [{ tag: "span[data-merge]", getAttrs: (el) => ({ field: el.getAttribute("data-merge"), fallback: el.getAttribute("data-fallback") ?? "" }) }];
  },
  renderHTML({ node }) {
    const f = node.attrs.field as MergeField;
    return ["span", { "data-merge": f, "data-fallback": node.attrs.fallback, class: "merge-chip", title: `Replaced by their ${MERGE_LABELS[f]?.label.toLowerCase() ?? f}${node.attrs.fallback ? ` (or “${node.attrs.fallback}” if we don’t know it)` : ""}` }, MERGE_LABELS[f]?.label ?? f];
  },
  renderText({ node }) {
    return node.attrs.fallback || "";
  },
});

const LineDoc = Node.create({ name: "doc", topNode: true, content: "paragraph" });
const NoEnter = Extension.create({
  name: "noEnter",
  addKeyboardShortcuts: () => ({ Enter: () => true, "Shift-Enter": () => true, "Mod-Enter": () => true }),
});

type Common = {
  placeholder?: string;
  className?: string;
  style?: React.CSSProperties;
  ariaLabel: string;
  /** Turns on the Link button (needs the list of our pages). */
  links?: LinkOptions;
  locale?: string;
  /** Offer "Insert their name / company". */
  merge?: boolean;
  dir?: "ltr" | "rtl";
  onFocus?: () => void;
  id?: string;
  /** Rich mode only: false = paragraphs and line breaks, no bold, links or lists (for fields the website shows as plain paragraphs). */
  formatting?: boolean;
  lang?: string;
};

export type RichEditorProps = Common & ({ mode: "rich"; value: RichDoc; onChange: (v: RichDoc) => void } | { mode: "line"; value: string; onChange: (v: string) => void });

const lineDoc = (s: string) => ({ type: "doc", content: [{ type: "paragraph", content: lineToInline(s) }] });
const toContent = (p: RichEditorProps) => (p.mode === "line" ? lineDoc(p.value) : p.value);

export function RichEditor(props: RichEditorProps) {
  const { mode, placeholder, className, style, ariaLabel, links, merge, dir, id, lang } = props;
  const plain = mode === "line" || props.formatting === false;
  const latest = useRef(props);
  useLayoutEffect(() => {
    latest.current = props;
  });
  /** What we last told the parent, so a parent update we caused doesn't reset the cursor. */
  const emitted = useRef(JSON.stringify(mode === "line" ? props.value : props.value));
  const toolbarRef = useRef<HTMLDivElement>(null);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      ...(mode === "line" ? [LineDoc, NoEnter] : []),
      StarterKit.configure({
        document: mode === "line" ? false : undefined,
        heading: false,
        blockquote: false,
        code: false,
        codeBlock: false,
        horizontalRule: false,
        orderedList: false,
        strike: false,
        underline: false,
        trailingNode: false,
        ...(plain ? { bulletList: false, listItem: false, listKeymap: false, bold: false, italic: false, link: false } : {}),
        ...(mode === "line" ? { hardBreak: false } : {}),
        ...(!plain ? { link: { openOnClick: false, autolink: true, linkOnPaste: true, protocols: ["mailto", "tel"], HTMLAttributes: { rel: null, target: null } } } : {}),
      }),
      MergeTag,
      Placeholder.configure({ placeholder: placeholder ?? "" }),
    ],
    content: toContent(props),
    editorProps: {
      attributes: {
        class: cn("rich-edit outline-none", mode === "line" && "rich-line"),
        "aria-label": ariaLabel,
        role: "textbox",
        ...(mode === "rich" ? { "aria-multiline": "true" } : {}),
        ...(dir ? { dir } : {}),
        ...(lang ? { lang } : {}),
        ...(id ? { id } : {}),
      },
    },
    onFocus: () => latest.current.onFocus?.(),
    onUpdate: ({ editor }) => {
      const json = editor.getJSON();
      const p = latest.current;
      if (p.mode === "line") {
        const v = inlineToLine((json.content?.[0]?.content ?? []) as RichInline[]);
        emitted.current = JSON.stringify(v);
        p.onChange(v);
      } else {
        const v = sanitizeRich(json);
        emitted.current = JSON.stringify(v);
        p.onChange(v);
      }
    },
  });

  // Undo/redo of the whole email, or a template change, replaces the value from outside.
  const valueKey = JSON.stringify(props.value);
  useEffect(() => {
    if (!editor || valueKey === emitted.current) return;
    emitted.current = valueKey;
    editor.commands.setContent(toContent(latest.current), { emitUpdate: false });
  }, [editor, valueKey]);

  return (
    <>
      <EditorContent editor={editor} className={className} style={style} />
      {editor && (merge || (!plain && (links || mode === "rich"))) && <Toolbar editor={editor} mode={plain ? "line" : mode} links={links} locale={props.locale ?? "en"} merge={!!merge} toolbarRef={toolbarRef} />}
    </>
  );
}

// ---------- Floating toolbar ----------

function Toolbar({
  editor,
  mode,
  links,
  locale,
  merge,
  toolbarRef,
}: {
  editor: Editor;
  mode: "rich" | "line";
  links?: LinkOptions;
  locale: string;
  merge: boolean;
  toolbarRef: React.RefObject<HTMLDivElement | null>;
}) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [linkOpen, setLinkOpen] = useState<{ from: number; to: number; href: string } | null>(null);
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      list: e.isActive("bulletList"),
      link: e.isActive("link") ? String(e.getAttributes("link").href ?? "") : null,
      empty: e.state.selection.empty,
    }),
  });

  useEffect(() => {
    const place = () => {
      if (!editor.isFocused && !toolbarRef.current?.contains(document.activeElement)) return;
      const { from, to, empty } = editor.state.selection;
      const box = editor.view.dom.getBoundingClientRect();
      if (empty) {
        // A caret only: sit above the start of the text box, out of the way.
        setPos({ x: box.left, y: box.top });
      } else {
        const a = editor.view.coordsAtPos(from);
        const b = editor.view.coordsAtPos(to);
        setPos({ x: Math.max(8, Math.min(a.left, b.left)), y: Math.min(a.top, b.top) });
      }
    };
    const onBlur = ({ event }: { event: FocusEvent }) => {
      const next = event.relatedTarget as globalThis.Node | null;
      if (next && toolbarRef.current?.contains(next)) return;
      setPos(null);
    };
    // A click anywhere else closes the toolbar and any open link box.
    const onDown = (e: MouseEvent) => {
      const t = e.target as globalThis.Node;
      if (toolbarRef.current?.contains(t) || editor.view.dom.contains(t)) return;
      setLinkOpen(null);
      if (!editor.isFocused) setPos(null);
    };
    document.addEventListener("mousedown", onDown);
    editor.on("focus", place);
    editor.on("selectionUpdate", place);
    editor.on("blur", onBlur);
    window.addEventListener("scroll", place, true);
    return () => {
      editor.off("focus", place);
      editor.off("selectionUpdate", place);
      editor.off("blur", onBlur);
      window.removeEventListener("scroll", place, true);
      document.removeEventListener("mousedown", onDown);
    };
  }, [editor, toolbarRef]);

  if (!pos && !linkOpen) return null;
  const at = pos ?? { x: 0, y: 0 };
  const keep = (e: React.MouseEvent) => e.preventDefault();
  const insert = (field: MergeField) => editor.chain().focus().insertContent({ type: "mergeTag", attrs: { field, fallback: MERGE_LABELS[field].fallback } }).insertContent(" ").run();

  const openLink = () => {
    const { from, to } = editor.state.selection;
    if (s.link !== null) {
      editor.chain().extendMarkRange("link").run();
      const r = editor.state.selection;
      setLinkOpen({ from: r.from, to: r.to, href: s.link });
    } else setLinkOpen({ from, to, href: "" });
  };
  const applyLink = (href: string) => {
    if (!linkOpen) return;
    const chain = editor.chain().focus().setTextSelection({ from: linkOpen.from, to: linkOpen.to }).extendMarkRange("link");
    if (href) chain.setLink({ href }).run();
    else chain.unsetLink().run();
    setLinkOpen(null);
  };

  return createPortal(
    <div
      ref={toolbarRef}
      role="toolbar"
      aria-label="Text formatting"
      onMouseDown={(e) => {
        if (!(e.target as HTMLElement).closest("input,select,textarea")) keep(e);
      }}
      className="fixed z-50 -translate-y-full pb-1.5"
      style={{ left: Math.min(at.x, window.innerWidth - 380), top: at.y }}
    >
      <div className="flex items-center gap-0.5 border bg-popover p-0.5 text-popover-foreground shadow-md">
        {mode === "rich" && (
          <>
            <TB label="Bold (Ctrl+B)" on={s.bold} onClick={() => editor.chain().focus().toggleBold().run()}>
              <Bold />
            </TB>
            <TB label="Italic (Ctrl+I)" on={s.italic} onClick={() => editor.chain().focus().toggleItalic().run()}>
              <Italic />
            </TB>
            {links && (
              <TB label={s.link !== null ? "Change link" : s.empty ? "Select some words first, then add a link" : "Link"} on={s.link !== null} disabled={s.empty && s.link === null} onClick={openLink}>
                <Link2 />
                <span className="text-xs">Link</span>
              </TB>
            )}
            <TB label="Bulleted list" on={s.list} onClick={() => editor.chain().focus().toggleBulletList().run()}>
              <List />
            </TB>
          </>
        )}
        {merge && (
          <>
            {mode === "rich" && <span className="mx-0.5 h-5 w-px bg-border" />}
            <TB label="Insert their first name (or “friend” if we don’t know it)" onClick={() => insert("first_name")}>
              <UserRound />
              <span className="text-xs">Their name</span>
            </TB>
            <TB label="Insert their company (or “your team” if we don’t know it)" onClick={() => insert("company")}>
              <Building2 />
              <span className="text-xs">Company</span>
            </TB>
          </>
        )}
      </div>
      {s.link !== null && !linkOpen && links && (
        <div className="mt-1 max-w-sm border bg-popover px-2 py-1 text-[11px] text-muted-foreground shadow-sm">
          <LinkSummary links={links} url={s.link} />
        </div>
      )}
      {linkOpen && links && <LinkPopover links={links} locale={locale} initial={linkOpen.href} onApply={applyLink} onCancel={() => setLinkOpen(null)} />}
    </div>,
    document.body,
  );
}

function LinkPopover({ links, locale, initial, onApply, onCancel }: { links: LinkOptions; locale: string; initial: string; onApply: (href: string) => void; onCancel: () => void }) {
  const [v, setV] = useState(initial);
  return (
    <div
      className="mt-1 w-[22rem] space-y-3 border bg-popover p-3 shadow-md"
      onKeyDown={(e) => {
        if (e.key === "Escape") onCancel();
      }}
    >
      <p className="text-xs font-semibold">Where should these words go?</p>
      <LinkPicker links={links} locale={locale} value={v} onChange={setV} autoFocus />
      <div className="flex gap-2">
        <Button type="button" size="sm" disabled={!v} onClick={() => onApply(v)}>
          {initial ? "Update link" : "Add link"}
        </Button>
        {initial && (
          <Button type="button" size="sm" variant="ghost" onClick={() => onApply("")}>
            <Unlink /> Remove link
          </Button>
        )}
        <Button type="button" size="sm" variant="ghost" className="ms-auto" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

function TB({ label, on, disabled, onClick, children }: { label: string; on?: boolean; disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={on}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex h-7 min-w-7 items-center justify-center gap-1 px-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40 [&_svg]:size-3.5",
        on && "bg-primary/10 text-primary",
      )}
    >
      {children}
    </button>
  );
}
