"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Copy, GripVertical, Plus, Trash2 } from "lucide-react";
import { RichEditor } from "@/components/admin/rich/rich-editor";
import { BLOCK_LABELS, type Block, type BlockOf } from "@eset/shared/email/blocks";
import type { LinkOptions } from "@eset/shared/email/links";
import { blockBox, BUTTON_COLORS, C, emailChrome, renderBlock, SANS, SERIF, type RenderContext } from "@eset/shared/email/render";
import { cn } from "@/lib/utils";

// The email itself as the editing surface: 600 px wide, with the real logo
// header and footer. Headings, text, buttons and quotes are typed into in
// place; the other blocks show exactly the HTML that is sent, and are
// changed in the settings panel. Links in the canvas never navigate.

export type Keyed = { key: string; block: Block };

type Props = {
  blocks: Keyed[];
  ctx: RenderContext;
  selected: string | null;
  links: LinkOptions;
  locale: string;
  onSelect: (key: string | null) => void;
  onChange: (key: string, patch: Partial<Block>) => void;
  onMove: (from: number, to: number) => void;
  onDuplicate: (key: string) => void;
  onDelete: (key: string) => void;
  onInsert: (index: number) => void;
};

export function Canvas(p: Props) {
  const [drag, setDrag] = useState<{ from: number; over: number | null } | null>(null);
  const chrome = emailChrome(p.ctx);

  return (
    <div
      className="email-canvas overflow-x-auto bg-[#ece5d7] px-12 py-8"
      onClickCapture={(e) => {
        // Buttons and links inside the email must never leave the builder.
        if ((e.target as Element).closest(".email-static a, .email-chrome a")) e.preventDefault();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) p.onSelect(null);
      }}
    >
      <div className="mx-auto w-[600px]" dir={p.ctx.dir} style={{ fontFamily: SANS }}>
        <table width="100%" cellPadding={0} cellSpacing={0} className="email-chrome" style={{ borderCollapse: "collapse" }}>
          <tbody dangerouslySetInnerHTML={{ __html: chrome.header }} />
        </table>
        <div style={{ background: C.card, paddingTop: 40, paddingBottom: 24 }} onClick={(e) => e.target === e.currentTarget && p.onSelect(null)}>
          {p.blocks.length === 0 && (
            <div className="mx-12 border-2 border-dashed border-[#d9d0bf] px-6 py-12 text-center">
              <p style={{ fontFamily: SERIF, fontSize: 22, color: C.forestDeep }}>This email is empty</p>
              <p className="mt-1 text-sm" style={{ color: C.inkMute }}>
                Add a heading, some text, photos or lots.
              </p>
              <button type="button" onClick={() => p.onInsert(0)} className="mt-4 inline-flex h-9 items-center gap-1.5 px-4 text-sm font-semibold text-white" style={{ background: C.forest }}>
                <Plus className="size-4" /> Add something
              </button>
            </div>
          )}
          {p.blocks.map((k, i) => (
            <Frame
              key={k.key}
              k={k}
              i={i}
              count={p.blocks.length}
              p={p}
              drop={drag && drag.over != null && drag.from !== i ? (drag.over === i ? "before" : drag.over === i + 1 && i === p.blocks.length - 1 ? "after" : null) : null}
              dragging={drag?.from === i}
              onDragStart={() => setDrag({ from: i, over: null })}
              onDragOverHalf={(after) => drag && setDrag({ ...drag, over: after ? i + 1 : i })}
              onDrop={() => {
                if (drag && drag.over != null) {
                  const to = drag.over > drag.from ? drag.over - 1 : drag.over;
                  if (to !== drag.from) p.onMove(drag.from, to);
                }
                setDrag(null);
              }}
              onDragEnd={() => setDrag(null)}
              dragActive={!!drag}
            />
          ))}
          {p.blocks.length > 0 && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => p.onInsert(p.blocks.length)}
                className="inline-flex h-8 items-center gap-1.5 border border-dashed border-[#c9bfac] px-3 text-xs font-semibold text-[#46504a] hover:border-[#124234] hover:text-[#124234]"
              >
                <Plus className="size-3.5" /> Add to the end
              </button>
            </div>
          )}
        </div>
        <table width="100%" cellPadding={0} cellSpacing={0} className="email-chrome" style={{ borderCollapse: "collapse" }}>
          <tbody dangerouslySetInnerHTML={{ __html: chrome.footer }} />
        </table>
      </div>
    </div>
  );
}

function Frame({
  k,
  i,
  count,
  p,
  drop,
  dragging,
  dragActive,
  onDragStart,
  onDragOverHalf,
  onDrop,
  onDragEnd,
}: {
  k: Keyed;
  i: number;
  count: number;
  p: Props;
  drop: "before" | "after" | null;
  dragging: boolean;
  dragActive: boolean;
  onDragStart: () => void;
  onDragOverHalf: (after: boolean) => void;
  onDrop: () => void;
  onDragEnd: () => void;
}) {
  const sel = p.selected === k.key;
  const label = BLOCK_LABELS[k.block.type].label;
  return (
    <div
      data-block={k.key}
      className={cn("group/blk relative outline-offset-[-1px]", sel ? "outline-2 outline-[#124234] outline-solid" : "hover:outline-1 hover:outline-[#93b5a7] hover:outline-dashed", dragging && "opacity-40")}
      onMouseDown={() => !sel && p.onSelect(k.key)}
      onFocusCapture={() => !sel && p.onSelect(k.key)}
      onDragOver={(e) => {
        if (!dragActive) return;
        e.preventDefault();
        const r = e.currentTarget.getBoundingClientRect();
        onDragOverHalf(e.clientY > r.top + r.height / 2);
      }}
      onDrop={(e) => {
        if (!dragActive) return;
        e.preventDefault();
        onDrop();
      }}
    >
      {drop && <div className={cn("pointer-events-none absolute inset-x-0 z-10 h-1 bg-[#b5843a]", drop === "before" ? "-top-0.5" : "-bottom-0.5")} />}
      {/* Inserting between blocks: a "+" on the top edge, overlaid so spacing stays exact. */}
      <div className="absolute inset-x-0 -top-3 z-20 flex h-6 justify-center opacity-0 transition-opacity group-hover/blk:opacity-100 focus-within:opacity-100">
        <button
          type="button"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => p.onInsert(i)}
          title="Add something here"
          className="flex size-6 items-center justify-center rounded-full border border-[#124234] bg-[#fffdf8] text-[#124234] shadow-sm hover:bg-[#124234] hover:text-white"
        >
          <Plus className="size-3.5" />
          <span className="sr-only">Add something above {label}</span>
        </button>
      </div>
      {sel && <span className="pointer-events-none absolute -top-5 start-0 z-10 bg-[#124234] px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-white uppercase">{label}</span>}

      <div className={cn("absolute -start-10 top-0 z-10 flex flex-col gap-0.5 focus-within:opacity-100", sel ? "opacity-100" : "opacity-0 group-hover/blk:opacity-100")}>
        <span
          role="button"
          tabIndex={0}
          draggable
          aria-label={`Move ${label}: drag, or use the up and down arrow keys`}
          title="Drag to move (or focus and press ↑ ↓)"
          onDragStart={(e) => {
            e.dataTransfer.effectAllowed = "move";
            e.dataTransfer.setData("text/plain", k.key);
            const frame = e.currentTarget.closest("[data-block]");
            if (frame) e.dataTransfer.setDragImage(frame, 20, 20);
            onDragStart();
          }}
          onDragEnd={onDragEnd}
          onKeyDown={(e) => {
            const to = e.key === "ArrowUp" ? i - 1 : e.key === "ArrowDown" ? i + 1 : -1;
            if (to < 0 || to >= count) return;
            e.preventDefault();
            p.onMove(i, to);
            // Keep focus on the handle of the block that moved, so arrows can be pressed again.
            setTimeout(() => document.querySelector<HTMLElement>(`[data-block="${k.key}"] [draggable]`)?.focus(), 0);
          }}
          className="flex size-7 cursor-grab items-center justify-center border bg-card text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary active:cursor-grabbing"
        >
          <GripVertical className="size-4" />
        </span>
        <EdgeBtn label="Move up" disabled={i === 0} onClick={() => p.onMove(i, i - 1)}>
          <ArrowUp />
        </EdgeBtn>
        <EdgeBtn label="Move down" disabled={i === count - 1} onClick={() => p.onMove(i, i + 1)}>
          <ArrowDown />
        </EdgeBtn>
      </div>
      <div className={cn("absolute -end-10 top-0 z-10 flex flex-col gap-0.5 focus-within:opacity-100", sel ? "opacity-100" : "opacity-0 group-hover/blk:opacity-100")}>
        <EdgeBtn label="Duplicate" onClick={() => p.onDuplicate(k.key)}>
          <Copy />
        </EdgeBtn>
        <EdgeBtn label="Delete" danger onClick={() => p.onDelete(k.key)}>
          <Trash2 />
        </EdgeBtn>
      </div>

      <BlockView k={k} p={p} />
    </div>
  );
}

function EdgeBtn({ label, onClick, disabled, danger, children }: { label: string; onClick: () => void; disabled?: boolean; danger?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={onClick}
      className={cn("flex size-7 items-center justify-center border bg-card text-muted-foreground hover:text-foreground disabled:opacity-30 [&_svg]:size-3.5", danger && "hover:text-destructive")}
    >
      {children}
    </button>
  );
}

// ---------- What each block looks like while editing ----------

function Box({ b, ctx, children }: { b: Block; ctx: RenderContext; children: React.ReactNode }) {
  const box = blockBox(b, ctx);
  return <div style={{ background: box.bg ?? undefined, padding: `${box.top}px 48px ${box.bottom}px 48px`, textAlign: box.align as "left" }}>{children}</div>;
}

function BlockView({ k, p }: { k: Keyed; p: Props }) {
  const b = k.block;
  const ctx = p.ctx;
  const th = blockBox(b, ctx).theme;
  const align = blockBox(b, ctx).align as "left";
  const set = (patch: Partial<Block>) => p.onChange(k.key, patch);
  const common = { links: p.links, locale: p.locale, dir: ctx.dir, onFocus: () => p.onSelect(k.key) };

  switch (b.type) {
    case "heading": {
      const size = b.size === "xl" ? 34 : b.size === "lg" ? 26 : 20;
      return (
        <Box b={b} ctx={ctx}>
          <RichEditor
            {...common}
            mode="line"
            merge
            ariaLabel="Heading"
            placeholder="Type a heading"
            value={b.text}
            onChange={(text) => set({ text })}
            style={{ fontFamily: SERIF, fontSize: size, lineHeight: 1.18, color: th.strong, letterSpacing: "-0.2px", textAlign: align }}
          />
        </Box>
      );
    }
    case "text":
      return (
        <Box b={b} ctx={ctx}>
          <RichEditor
            {...common}
            mode="rich"
            merge
            ariaLabel="Text"
            placeholder="Start typing. Select words to make them bold or add a link."
            value={b.text}
            onChange={(text) => set({ text })}
            style={{ fontFamily: SANS, fontSize: 16, lineHeight: 1.65, color: th.body, textAlign: align }}
          />
        </Box>
      );
    case "button": {
      const c = BUTTON_COLORS[b.color ?? "forest"];
      const bg = th.onDark && (b.color ?? "forest") === "forest" ? BUTTON_COLORS.sun : c;
      const solid = b.style === "solid";
      return (
        <Box b={b} ctx={ctx}>
          <span
            className="inline-flex items-baseline"
            style={{
              background: solid ? bg.bg : "transparent",
              border: `1.5px solid ${th.onDark && !solid ? C.paper : bg.bg}`,
              padding: "14px 30px",
              fontFamily: SANS,
              fontSize: 15,
              lineHeight: 1.2,
              fontWeight: 600,
              color: solid ? bg.fg : th.onDark ? C.paper : bg.bg,
              borderRadius: 2,
            }}
          >
            <RichEditor {...common} mode="line" merge ariaLabel="Button text" placeholder="Button text" value={b.label} onChange={(label) => set({ label })} className="min-w-8" />
            <span aria-hidden>&nbsp;&rarr;</span>
          </span>
          {!b.url && <p className="mt-2 text-[11px] font-medium text-amber-700">Choose where this button goes in the settings on the right.</p>}
        </Box>
      );
    }
    case "quote": {
      const side = ctx.dir === "rtl" ? "borderRight" : "borderLeft";
      return (
        <Box b={b} ctx={ctx}>
          <div style={{ [side]: `3px solid ${C.sun}`, padding: "4px 20px", textAlign: align }}>
            <div className="flex" style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 21, lineHeight: 1.45, color: th.strong }}>
              <span aria-hidden>“</span>
              <RichEditor {...common} mode="line" ariaLabel="Quote" placeholder="What did they say?" value={b.text} onChange={(text) => set({ text })} className="min-w-0 flex-1" />
              <span aria-hidden>”</span>
            </div>
            <RichEditor
              {...common}
              mode="line"
              ariaLabel="Who said it"
              placeholder="Name, company, city"
              value={b.cite}
              onChange={(cite) => set({ cite })}
              style={{ marginTop: 10, fontFamily: SANS, fontSize: 13, lineHeight: 1.5, color: th.mute }}
            />
          </div>
        </Box>
      );
    }
    case "columns":
      return <ColumnsView b={b} k={k} p={p} />;
    default: {
      const html = renderBlock(b, ctx).html;
      if (!html) return <EmptyBlock b={b} />;
      return (
        <table width="100%" cellPadding={0} cellSpacing={0} className="email-static" style={{ borderCollapse: "collapse" }}>
          <tbody dangerouslySetInnerHTML={{ __html: html }} />
        </table>
      );
    }
  }
}

function ColumnsView({ b, k, p }: { b: BlockOf<"columns">; k: Keyed; p: Props }) {
  const ctx = p.ctx;
  const th = blockBox(b, ctx).theme;
  const set = (patch: Partial<Block>) => p.onChange(k.key, patch);
  const common = { links: p.links, locale: p.locale, dir: ctx.dir, onFocus: () => p.onSelect(k.key) };
  const image = (
    <div style={{ width: "44%" }} className="shrink-0">
      {b.image ? (
        // eslint-disable-next-line @next/next/no-img-element -- the email's own image
        <img src={b.image} alt={b.alt} style={{ display: "block", width: "100%", height: "auto", background: C.mist }} />
      ) : (
        <div className="flex aspect-[4/3] items-center justify-center border border-dashed border-[#c9bfac] bg-[#ece5d7] px-3 text-center text-xs text-[#7a7d72]">Add a photo in the settings on the right</div>
      )}
    </div>
  );
  const text = (
    <div className="min-w-0 flex-1 self-center" style={{ textAlign: ctx.dir === "rtl" ? "right" : "left" }}>
      <RichEditor
        {...common}
        mode="line"
        merge
        ariaLabel="Heading beside the photo"
        placeholder="A short heading"
        value={b.heading}
        onChange={(heading) => set({ heading })}
        style={{ marginBottom: 10, fontFamily: SERIF, fontSize: 22, lineHeight: 1.22, color: th.strong }}
      />
      <RichEditor
        {...common}
        mode="rich"
        merge
        ariaLabel="Text beside the photo"
        placeholder="A few sentences."
        value={b.text}
        onChange={(t) => set({ text: t })}
        style={{ fontFamily: SANS, fontSize: 15, lineHeight: 1.65, color: th.body }}
      />
      {b.label && (
        <span className="inline-block" style={{ border: `1.5px solid ${th.onDark ? C.paper : C.forest}`, padding: "14px 30px", fontFamily: SANS, fontSize: 15, fontWeight: 600, color: th.onDark ? C.paper : C.forest }}>
          {b.label}&nbsp;&rarr;
        </span>
      )}
    </div>
  );
  return (
    <Box b={b} ctx={ctx}>
      <div className="flex gap-6">
        {b.side === "right" ? (
          <>
            {text}
            {image}
          </>
        ) : (
          <>
            {image}
            {text}
          </>
        )}
      </div>
    </Box>
  );
}

function EmptyBlock({ b }: { b: Block }) {
  const what: Partial<Record<Block["type"], string>> = {
    image: "Add a photo in the settings on the right.",
    coffee: "Choose a lot in the settings on the right.",
    lots: "Tick the lots to show in the settings on the right.",
    event: "Give the event a name in the settings on the right.",
    signature: "Choose a person in the settings on the right.",
    social: "No social links yet. Add them in Settings, under Social links.",
    video: "Paste the video link in the settings on the right.",
    facts: "Type the figures in the settings on the right.",
  };
  return (
    <div className="mx-12 my-2 border border-dashed border-[#c9bfac] bg-[#f5f0e7] px-4 py-6 text-center">
      <p className="text-sm font-semibold" style={{ color: C.forestDeep }}>
        {BLOCK_LABELS[b.type].label}
      </p>
      <p className="mt-0.5 text-xs" style={{ color: C.inkMute }}>
        {what[b.type] ?? "Fill this in on the right."}
      </p>
    </div>
  );
}
