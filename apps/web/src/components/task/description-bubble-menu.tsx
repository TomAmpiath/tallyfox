import { PluginKey } from "@tiptap/pm/state";
import type { Editor } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import {
  Bold,
  Code,
  Heading2,
  Italic,
  Link2,
  List,
  ListOrdered,
  ListTodo,
  SquareCode,
  Strikethrough,
  TextQuote,
  Underline,
  Unlink,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

const OVERFLOW_CLIP_RE = /(auto|scroll|hidden|clip)/;

/**
 * Finds the nearest enclosing overflow-clipping container for the editor.
 *
 * Floating UI's default `boundary: "clippingAncestors"` drops `position: static`
 * scroll/overflow ancestors for an `absolute` floating element whose
 * `offsetParent` sits above them (such as `TaskDrawer`'s `ScrollAreaViewport`,
 * whose CSS `mask-image` still clips descendants at its border box). Passing
 * the enclosing scroll container explicitly as `boundary` lets `shift` and
 * `flip` clamp inside the drawer or dialog bounds instead of the viewport.
 */
export function findClippingBoundary(
  element: HTMLElement,
  getStyle: (el: Element) => CSSStyleDeclaration = (el) =>
    window.getComputedStyle(el),
): HTMLElement {
  let current = element.parentElement;
  while (
    current &&
    current !== document.body &&
    current !== document.documentElement
  ) {
    const style = getStyle(current);
    if (
      OVERFLOW_CLIP_RE.test(
        `${style.overflow} ${style.overflowX} ${style.overflowY}`,
      )
    ) {
      return current;
    }
    current = current.parentElement;
  }
  return element;
}

function normalizeHref(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^(https?:\/\/|mailto:|#|\/)/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function MenuButton({
  label,
  active,
  onRun,
  children,
}: {
  label: string;
  active?: boolean;
  onRun: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      data-active={active}
      onClick={onRun}
      className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-[active=true]:bg-accent data-[active=true]:text-foreground"
    >
      {children}
    </button>
  );
}

export default function DescriptionBubbleMenu({ editor }: { editor: Editor }) {
  const { t } = useTranslation("task");
  const [linkOpen, setLinkOpen] = useState(false);
  const [href, setHref] = useState("");
  const [boundary, setBoundary] = useState<HTMLElement | null>(null);
  const pluginKey = useMemo(() => new PluginKey("descriptionBubbleMenu"), []);

  useEffect(() => {
    if (editor.isDestroyed) return;
    if (editor.view.dom.parentElement) {
      setBoundary(findClippingBoundary(editor.view.dom));
      return;
    }
    const frame = requestAnimationFrame(() => {
      if (!editor.isDestroyed) {
        setBoundary(findClippingBoundary(editor.view.dom));
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [editor]);

  useEffect(() => {
    if (!linkOpen) return;
    setHref(editor.getAttributes("link").href ?? "");
  }, [linkOpen, editor]);

  // Re-run Floating UI positioning when the inline link input opens or closes
  // so the wider/narrower menu re-clamps inside the drawer/dialog bounds.
  useEffect(() => {
    if (!boundary || editor.isDestroyed) return;
    const frame = requestAnimationFrame(() => {
      if (!editor.isDestroyed) {
        editor.view.dispatch(
          editor.state.tr.setMeta(pluginKey, "updatePosition"),
        );
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [boundary, editor, linkOpen, pluginKey]);

  const bubbleOptions = useMemo(
    () =>
      boundary
        ? {
            placement: "top" as const,
            offset: 8,
            flip: { boundary, padding: 8 },
            shift: { boundary, padding: 8 },
            scrollTarget: boundary,
            onHide: () => setLinkOpen(false),
          }
        : undefined,
    [boundary],
  );

  // Mount BubbleMenu only after the enclosing scroll/clipping boundary is
  // resolved so TipTap registers the plugin with `boundary` on first mount
  // (TipTap's React wrapper skips the first post-init `updateOptions` effect,
  // which otherwise drops a boundary computed in the same commit).
  if (!boundary || !bubbleOptions) return null;

  function applyLink() {
    const normalized = normalizeHref(href);
    if (normalized) {
      editor
        .chain()
        .focus()
        .extendMarkRange("link")
        .setLink({ href: normalized })
        .run();
    } else {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
    }
    setLinkOpen(false);
  }

  const iconClass = "size-4";

  return (
    <BubbleMenu
      editor={editor}
      pluginKey={pluginKey}
      options={bubbleOptions}
      className="z-20 flex max-w-[calc(100%-1rem)] items-center gap-0.5 overflow-x-auto rounded-lg border border-border bg-popover p-1 shadow-md"
    >
      <MenuButton
        label={t("description.heading2")}
        active={editor.isActive("heading", { level: 2 })}
        onRun={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
      >
        <Heading2 className={iconClass} aria-hidden="true" />
      </MenuButton>
      <MenuButton
        label={t("description.bulletList")}
        active={editor.isActive("bulletList")}
        onRun={() => editor.chain().focus().toggleBulletList().run()}
      >
        <List className={iconClass} aria-hidden="true" />
      </MenuButton>
      <MenuButton
        label={t("description.taskList")}
        active={editor.isActive("taskList")}
        onRun={() => editor.chain().focus().toggleTaskList().run()}
      >
        <ListTodo className={iconClass} aria-hidden="true" />
      </MenuButton>
      <MenuButton
        label={t("description.orderedList")}
        active={editor.isActive("orderedList")}
        onRun={() => editor.chain().focus().toggleOrderedList().run()}
      >
        <ListOrdered className={iconClass} aria-hidden="true" />
      </MenuButton>
      <MenuButton
        label={t("description.blockquote")}
        active={editor.isActive("blockquote")}
        onRun={() => editor.chain().focus().toggleBlockquote().run()}
      >
        <TextQuote className={iconClass} aria-hidden="true" />
      </MenuButton>
      <MenuButton
        label={t("description.codeBlock")}
        active={editor.isActive("codeBlock")}
        onRun={() => editor.chain().focus().toggleCodeBlock().run()}
      >
        <SquareCode className={iconClass} aria-hidden="true" />
      </MenuButton>
      <span aria-hidden="true" className="mx-0.5 h-4 w-px shrink-0 bg-border" />
      <MenuButton
        label={t("description.bold")}
        active={editor.isActive("bold")}
        onRun={() => editor.chain().focus().toggleBold().run()}
      >
        <Bold className={iconClass} aria-hidden="true" />
      </MenuButton>
      <MenuButton
        label={t("description.italic")}
        active={editor.isActive("italic")}
        onRun={() => editor.chain().focus().toggleItalic().run()}
      >
        <Italic className={iconClass} aria-hidden="true" />
      </MenuButton>
      <MenuButton
        label={t("description.underline")}
        active={editor.isActive("underline")}
        onRun={() => editor.chain().focus().toggleUnderline().run()}
      >
        <Underline className={iconClass} aria-hidden="true" />
      </MenuButton>
      <MenuButton
        label={t("description.strikethrough")}
        active={editor.isActive("strike")}
        onRun={() => editor.chain().focus().toggleStrike().run()}
      >
        <Strikethrough className={iconClass} aria-hidden="true" />
      </MenuButton>
      <MenuButton
        label={t("description.inlineCode")}
        active={editor.isActive("code")}
        onRun={() => editor.chain().focus().toggleCode().run()}
      >
        <Code className={iconClass} aria-hidden="true" />
      </MenuButton>
      <MenuButton
        label={t("description.link")}
        active={editor.isActive("link")}
        onRun={() => setLinkOpen((open) => !open)}
      >
        <Link2 className={iconClass} aria-hidden="true" />
      </MenuButton>
      {linkOpen && (
        <span className="flex shrink-0 items-center gap-1 pl-1">
          <input
            autoFocus
            value={href}
            aria-label={t("description.linkUrl")}
            placeholder={t("description.linkPlaceholder")}
            onChange={(event) => setHref(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                applyLink();
              } else if (event.key === "Escape") {
                setLinkOpen(false);
              }
            }}
            className={cn(
              "h-7 w-44 rounded-md border border-input bg-background px-2 text-xs",
              "outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring",
            )}
          />
          <MenuButton label={t("description.applyLink")} onRun={applyLink}>
            <Link2 className={iconClass} aria-hidden="true" />
          </MenuButton>
          {editor.isActive("link") && (
            <MenuButton
              label={t("description.removeLink")}
              onRun={() => {
                editor
                  .chain()
                  .focus()
                  .extendMarkRange("link")
                  .unsetLink()
                  .run();
                setLinkOpen(false);
              }}
            >
              <Unlink className={iconClass} aria-hidden="true" />
            </MenuButton>
          )}
        </span>
      )}
    </BubbleMenu>
  );
}
