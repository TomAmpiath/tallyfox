import { Node, mergeAttributes, type Editor } from "@tiptap/core";
import {
  NodeViewWrapper,
  ReactNodeViewRenderer,
  type NodeViewProps,
} from "@tiptap/react";
import { FileSymlink, Pencil, X } from "lucide-react";
import { useState } from "react";
import {
  localFileName,
  localFileOpenUrl,
  normalizeLocalFilePath,
} from "@/lib/pages/local-file";
import type { PageSlashCommandAdditionalEntry } from "./page-slash-commands";
import { usePageEditorEditable } from "./page-editor-context";

function LocalFileNodeView({
  node,
  updateAttributes,
  deleteNode,
  selected,
  editor,
}: NodeViewProps) {
  const editable = usePageEditorEditable(editor);
  const path =
    typeof node.attrs.path === "string"
      ? normalizeLocalFilePath(node.attrs.path)
      : null;
  const [editing, setEditing] = useState(!path);
  const [draft, setDraft] = useState(path ?? "");
  const [label, setLabel] = useState(
    typeof node.attrs.name === "string" ? node.attrs.name : "",
  );
  const [error, setError] = useState("");
  const name =
    typeof node.attrs.name === "string" && node.attrs.name.trim()
      ? node.attrs.name
      : path
        ? localFileName(path)
        : "Local file";
  const save = () => {
    const next = normalizeLocalFilePath(draft);
    if (!next) {
      setError(
        "Enter an absolute path, such as /home/tom/Documents/report.pdf",
      );
      return;
    }
    updateAttributes({ path: next, name: label.trim() || localFileName(next) });
    setError("");
    setEditing(false);
  };
  return (
    <NodeViewWrapper
      as="span"
      className={`page-local-file ${selected ? "is-selected" : ""}`}
      contentEditable={false}
    >
      {editing && editable ? (
        <span
          className="page-local-file-form"
          onKeyDown={(event) => {
            event.stopPropagation();
            if (event.key === "Enter") {
              event.preventDefault();
              save();
            }
            if (event.key === "Escape") {
              if (path) setEditing(false);
              else deleteNode();
            }
          }}
        >
          <strong>Link a local file</strong>
          <input
            aria-label="Local file path"
            placeholder="/home/tom/Documents/report.pdf"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            autoFocus
          />
          <input
            aria-label="File link label"
            placeholder="Label (optional)"
            value={label}
            onChange={(event) => setLabel(event.target.value)}
          />
          <span className="text-xs text-muted-foreground">
            Paste the file’s full path or file:// URL. The file stays where it
            is.
          </span>
          {error && (
            <span role="alert" className="text-xs text-destructive">
              {error}
            </span>
          )}
          <span className="flex gap-3">
            <button type="button" onClick={save}>
              Save link
            </button>
            <button
              type="button"
              onClick={() => {
                if (path) setEditing(false);
                else deleteNode();
              }}
            >
              Cancel
            </button>
          </span>
        </span>
      ) : (
        <>
          <button
            type="button"
            title={path ? `Open ${path}` : "Local file link is invalid"}
            disabled={!path}
            className="page-local-file-open"
            onClick={() => {
              const url = path ? localFileOpenUrl(path) : null;
              if (url) window.location.assign(url);
            }}
          >
            <FileSymlink className="size-4 shrink-0" aria-hidden="true" />
            <span>{name}</span>
          </button>
          {editable && (
            <>
              <button
                type="button"
                aria-label="Edit file link"
                title="Edit file link"
                onClick={() => {
                  setDraft(path ?? "");
                  setLabel(name);
                  setEditing(true);
                }}
              >
                <Pencil className="size-3" />
              </button>
              <button
                type="button"
                aria-label="Remove file link"
                title="Remove link (keeps the file)"
                onClick={deleteNode}
              >
                <X className="size-3" />
              </button>
            </>
          )}
        </>
      )}
    </NodeViewWrapper>
  );
}

export const PageLocalFileExtension = Node.create({
  name: "localFile",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,
  draggable: true,
  addAttributes() {
    return {
      path: {
        default: null,
        parseHTML: (element: HTMLElement) =>
          normalizeLocalFilePath(element.getAttribute("data-file-path") ?? ""),
        renderHTML: (attrs: Record<string, unknown>) =>
          typeof attrs.path === "string" && normalizeLocalFilePath(attrs.path)
            ? { "data-file-path": attrs.path }
            : {},
      },
      name: { default: "" },
    };
  },
  parseHTML() {
    return [{ tag: 'span[data-type="local-file"]' }];
  },
  renderHTML({ node, HTMLAttributes }) {
    return [
      "span",
      mergeAttributes(HTMLAttributes, { "data-type": "local-file" }),
      node.attrs.name || "Local file",
    ];
  },
  addNodeView() {
    return ReactNodeViewRenderer(LocalFileNodeView);
  },
});

export function insertLocalFile(editor: Editor) {
  if (editor.isEditable)
    editor.chain().focus().insertContent({ type: "localFile" }).run();
}

export function createLocalFileSlashCommand(): PageSlashCommandAdditionalEntry {
  return {
    section: "general",
    pushAfter: "image",
    item: {
      key: "local-file",
      commandKey: "local-file",
      title: "Local file",
      description: "Link to an existing file on your computer",
      searchTerms: ["file", "attachment", "local", "link", "document", "pdf"],
      icon: <FileSymlink className="size-3.5" aria-hidden="true" />,
      command: ({ editor, range }) => {
        editor.chain().focus().deleteRange(range).run();
        insertLocalFile(editor);
      },
    },
  };
}
