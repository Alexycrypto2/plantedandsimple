import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  List,
  ListOrdered,
  Quote,
  Link2,
  Table as TableIcon,
  Image as ImageIcon,
  Plus,
  Undo2,
  Redo2,
  Lightbulb,
  Trash2,
  ExternalLink,
} from "lucide-react";
import { editorExtensions } from "./editor-extensions";

export type RichBodyHandle = {
  insertHtml: (html: string) => void;
  insertFigure: (url: string, alt: string) => void;
};

const ghost =
  "inline-flex items-center gap-1.5 rounded-xl border border-forest/15 px-3 py-2 text-xs font-semibold text-charcoal/75 hover:bg-forest/5 disabled:opacity-40";
const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function Tool({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={!!active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`${ghost} ${active ? "border-forest bg-forest text-cream hover:bg-forest" : ""}`}
    >
      {children}
    </button>
  );
}

/**
 * Visual article editor (TipTap). HTML in, HTML out — the same contract
 * the old contentEditable pane had, but with real toggles, active states,
 * link edit/remove, tables and undo/redo. The schema in
 * editor-extensions.ts preserves Planted's article constructs
 * (figures, callouts, FAQ, recipe cards…) on load/save.
 */
export const RichBodyEditor = forwardRef<
  RichBodyHandle,
  {
    html: string;
    onChange: (html: string) => void;
    onPickPhoto: () => void;
    onUploadPhoto: (f: File | undefined) => void;
  }
>(function RichBodyEditor({ html, onChange, onPickPhoto, onUploadPhoto }, ref) {
  const lastEmitted = useRef<string>(html);
  const [linkBar, setLinkBar] = useState<null | { href: string }>(null);

  const editor = useEditor({
    extensions: editorExtensions(),
    content: html || "<p></p>",
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class:
          "article-body tiptap-body min-h-[28rem] max-h-[40rem] overflow-y-auto bg-cream/20 p-4 outline-none",
      },
    },
    onUpdate: ({ editor: ed }) => {
      const next = ed.getHTML();
      if (next !== lastEmitted.current) {
        lastEmitted.current = next;
        onChange(next);
      }
    },
  });

  // External changes (autosave restore, article-photo swap, HTML mode edits)
  // flow in without echoing back as a fresh edit.
  useEffect(() => {
    if (!editor) return;
    if (html !== lastEmitted.current && html !== editor.getHTML()) {
      lastEmitted.current = html;
      editor.commands.setContent(html || "<p></p>", { emitUpdate: false });
    }
  }, [editor, html]);

  useImperativeHandle(ref, () => ({
    insertHtml: (snippet: string) => {
      if (!editor) {
        onChange(html + snippet);
        return;
      }
      editor.chain().focus().insertContent(snippet).run();
    },
    insertFigure: (url: string, alt: string) => {
      const figure = `<figure class="article-figure"><img src="${esc(url)}" alt="${esc(alt)}" loading="lazy" /><figcaption>${esc(alt)}</figcaption></figure><p></p>`;
      if (!editor) {
        onChange(html + figure);
        return;
      }
      editor.chain().focus().insertContent(figure).run();
    },
  }));

  const state = useEditorState({
    editor,
    selector: ({ editor: ed }) => {
      if (!ed) return null;
      const sel = ed.state.selection as {
        node?: {
          type: { name: string };
          attrs: Record<string, unknown>;
          textContent: string;
          childCount: number;
          child: (i: number) => {
            type: { name: string };
            textContent: string;
            attrs: Record<string, unknown>;
          };
        };
        from: number;
      };
      let photo: { pos: number; kind: string; alt: string; caption: string } | null = null;
      if (
        sel.node &&
        (sel.node.type.name === "articleFigure" || sel.node.type.name === "articleImage")
      ) {
        const img = sel.node.type.name === "articleImage" ? sel.node : sel.node.child(0);
        const cap =
          sel.node.type.name === "articleFigure" && sel.node.childCount > 1
            ? sel.node.child(1).textContent
            : "";
        photo = {
          pos: sel.from,
          kind: sel.node.type.name,
          alt: String(img.attrs.alt ?? ""),
          caption: cap,
        };
      }
      return {
        h2: ed.isActive("heading", { level: 2 }),
        h3: ed.isActive("heading", { level: 3 }),
        bold: ed.isActive("bold"),
        italic: ed.isActive("italic"),
        underline: ed.isActive("underline"),
        strike: ed.isActive("strike"),
        bullet: ed.isActive("bulletList"),
        ordered: ed.isActive("orderedList"),
        quote: ed.isActive("blockquote"),
        link: ed.isActive("link"),
        linkHref: String(ed.getAttributes("link").href ?? ""),
        table: ed.isActive("table"),
        canUndo: ed.can().undo(),
        canRedo: ed.can().redo(),
        photo,
      };
    },
  });

  if (!editor) {
    return (
      <div className="min-h-[28rem] bg-cream/20 p-4 text-sm text-charcoal/50">Loading editor…</div>
    );
  }

  const chain = () => editor.chain().focus();
  const applyLink = () => {
    const href = (linkBar?.href ?? "").trim();
    if (!href) return;
    if (!/^(\/|#|https?:\/\/|mailto:|tel:)/i.test(href)) {
      window.alert("Use a web address starting with / , https:// , mailto: or tel:");
      return;
    }
    const { from, to } = editor.state.selection;
    if (from === to && !editor.isActive("link")) {
      chain()
        .insertContent(`<a href="${esc(href)}">${esc(href)}</a>`)
        .run();
    } else {
      chain().extendMarkRange("link").setLink({ href }).run();
    }
    setLinkBar(null);
  };

  const setPhotoAlt = (alt: string) => {
    if (!state?.photo) return;
    const { pos, kind } = state.photo;
    const node = editor.state.doc.nodeAt(pos);
    if (!node) return;
    const tr = editor.state.tr;
    if (kind === "articleImage") {
      tr.setNodeMarkup(pos, undefined, { ...node.attrs, alt });
    } else {
      const img = node.child(0);
      tr.setNodeMarkup(pos + 1, undefined, { ...img.attrs, alt });
    }
    editor.view.dispatch(tr);
  };
  const setPhotoCaption = (caption: string) => {
    if (!state?.photo || state.photo.kind !== "articleFigure") return;
    const { pos } = state.photo;
    const node = editor.state.doc.nodeAt(pos);
    if (!node) return;
    const imgSize = node.child(0).nodeSize;
    const schema = editor.schema;
    const captionNode = schema.nodes.figcaption.create(
      node.childCount > 1 ? node.child(1).attrs : null,
      caption ? schema.text(caption) : undefined,
    );
    const tr = editor.state.tr;
    if (node.childCount > 1) {
      const capPos = pos + 1 + imgSize;
      tr.replaceWith(capPos, capPos + node.child(1).nodeSize, captionNode);
    } else {
      tr.insert(pos + 1 + imgSize, captionNode);
    }
    editor.view.dispatch(tr);
  };
  const removePhoto = () => {
    if (!state?.photo) return;
    const node = editor.state.doc.nodeAt(state.photo.pos);
    if (!node) return;
    editor.view.dispatch(editor.state.tr.delete(state.photo.pos, state.photo.pos + node.nodeSize));
    editor.commands.focus();
  };

  return (
    <div>
      <div className="flex flex-wrap gap-1.5 border-b border-forest/10 p-2">
        <Tool label="Undo" disabled={!state?.canUndo} onClick={() => chain().undo().run()}>
          <Undo2 className="size-3.5" />
        </Tool>
        <Tool label="Redo" disabled={!state?.canRedo} onClick={() => chain().redo().run()}>
          <Redo2 className="size-3.5" />
        </Tool>
        <Tool
          label="Heading 2"
          active={state?.h2}
          onClick={() => chain().toggleHeading({ level: 2 }).run()}
        >
          H2
        </Tool>
        <Tool
          label="Heading 3"
          active={state?.h3}
          onClick={() => chain().toggleHeading({ level: 3 }).run()}
        >
          H3
        </Tool>
        <Tool label="Bold" active={state?.bold} onClick={() => chain().toggleBold().run()}>
          <Bold className="size-3.5" />
        </Tool>
        <Tool label="Italic" active={state?.italic} onClick={() => chain().toggleItalic().run()}>
          <Italic className="size-3.5" />
        </Tool>
        <Tool
          label="Underline"
          active={state?.underline}
          onClick={() => chain().toggleUnderline().run()}
        >
          <Underline className="size-3.5" />
        </Tool>
        <Tool
          label="Strikethrough"
          active={state?.strike}
          onClick={() => chain().toggleStrike().run()}
        >
          <Strikethrough className="size-3.5" />
        </Tool>
        <Tool
          label="Bullet list"
          active={state?.bullet}
          onClick={() => chain().toggleBulletList().run()}
        >
          <List className="size-3.5" /> Bullets
        </Tool>
        <Tool
          label="Numbered list"
          active={state?.ordered}
          onClick={() => chain().toggleOrderedList().run()}
        >
          <ListOrdered className="size-3.5" /> Numbered
        </Tool>
        <Tool
          label="Quote"
          active={state?.quote}
          onClick={() => {
            if (editor.isActive("blockquote")) chain().toggleBlockquote().run();
            else
              chain()
                .toggleBlockquote()
                .updateAttributes("blockquote", { class: "article-quote" })
                .run();
          }}
        >
          <Quote className="size-3.5" /> Quote
        </Tool>
        <Tool
          label="Tip box"
          onClick={() => {
            const sel = editor.state.doc.textBetween(
              editor.state.selection.from,
              editor.state.selection.to,
              " ",
            );
            chain()
              .insertContent(
                `<aside class="article-callout"><span>Tip</span><p>${esc(sel || "Write the tip here.")}</p></aside><p></p>`,
              )
              .run();
          }}
        >
          <Lightbulb className="size-3.5" /> Tip box
        </Tool>
        <Tool
          label="Link"
          active={state?.link}
          onClick={() => setLinkBar({ href: state?.linkHref ?? "" })}
        >
          <Link2 className="size-3.5" /> Link
        </Tool>
        <Tool
          label="Insert table"
          active={state?.table}
          onClick={() => chain().insertTable({ rows: 3, cols: 2, withHeaderRow: true }).run()}
        >
          <TableIcon className="size-3.5" /> Table
        </Tool>
        <button type="button" onClick={onPickPhoto} className={ghost}>
          <ImageIcon className="size-3.5" /> Photo
        </button>
        <label className={`${ghost} cursor-pointer`}>
          <Plus className="size-3.5" /> Upload photo
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => onUploadPhoto(e.target.files?.[0])}
          />
        </label>
      </div>

      {state?.table && (
        <div className="flex flex-wrap items-center gap-1.5 border-b border-forest/10 bg-cream/40 p-2">
          <span className="text-[11px] font-semibold text-charcoal/55">Table:</span>
          <button
            type="button"
            className={ghost}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => chain().addRowAfter().run()}
          >
            + Row
          </button>
          <button
            type="button"
            className={ghost}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => chain().addColumnAfter().run()}
          >
            + Column
          </button>
          <button
            type="button"
            className={ghost}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => chain().deleteRow().run()}
          >
            Delete row
          </button>
          <button
            type="button"
            className={ghost}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => chain().deleteColumn().run()}
          >
            Delete column
          </button>
          <button
            type="button"
            className={ghost}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => chain().deleteTable().run()}
          >
            <Trash2 className="size-3.5" /> Delete table
          </button>
        </div>
      )}

      {(linkBar || state?.link) && (
        <div className="flex flex-wrap items-center gap-2 border-b border-forest/10 bg-cream/40 p-2">
          <span className="text-[11px] font-semibold text-charcoal/55">Link address</span>
          <input
            className="min-w-52 flex-1 rounded-xl border border-forest/20 bg-white px-3 py-2 text-sm outline-none focus:border-forest"
            placeholder="/recipes/… or https://…"
            value={linkBar?.href ?? state?.linkHref ?? ""}
            onChange={(e) => setLinkBar({ href: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === "Enter") applyLink();
            }}
          />
          <button type="button" className={ghost} onClick={applyLink}>
            Apply link
          </button>
          {state?.link && (
            <>
              <a href={state.linkHref} target="_blank" rel="noreferrer" className={ghost}>
                <ExternalLink className="size-3.5" /> Open
              </a>
              <button
                type="button"
                className={ghost}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  chain().extendMarkRange("link").unsetLink().run();
                  setLinkBar(null);
                }}
              >
                Remove link
              </button>
            </>
          )}
          <button type="button" className={ghost} onClick={() => setLinkBar(null)}>
            Close
          </button>
        </div>
      )}

      {state?.photo && (
        <div className="flex flex-wrap items-center gap-2 border-b border-forest/10 bg-cream/40 p-2">
          <span className="text-[11px] font-semibold text-charcoal/55">Photo</span>
          <label className="flex items-center gap-1.5 text-[11px] font-semibold text-charcoal/55">
            Alt text
            <input
              className="w-44 rounded-xl border border-forest/20 bg-white px-2.5 py-1.5 text-sm font-normal outline-none focus:border-forest"
              value={state.photo.alt}
              onChange={(e) => setPhotoAlt(e.target.value)}
              placeholder="Describe the photo"
            />
          </label>
          {state.photo.kind === "articleFigure" && (
            <label className="flex items-center gap-1.5 text-[11px] font-semibold text-charcoal/55">
              Caption
              <input
                className="w-44 rounded-xl border border-forest/20 bg-white px-2.5 py-1.5 text-sm font-normal outline-none focus:border-forest"
                value={state.photo.caption}
                onChange={(e) => setPhotoCaption(e.target.value)}
                placeholder="Caption under photo"
              />
            </label>
          )}
          <button type="button" className={ghost} onClick={removePhoto}>
            <Trash2 className="size-3.5" /> Remove photo
          </button>
          <span className="text-[11px] text-charcoal/45">
            Swap the picture itself in “Article photos” below.
          </span>
        </div>
      )}

      <EditorContent editor={editor} />
    </div>
  );
});
