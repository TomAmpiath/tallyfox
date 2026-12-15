import { Node, mergeAttributes, type Editor } from "@tiptap/core";
import {
  NodeViewWrapper,
  ReactNodeViewRenderer,
  type NodeViewProps,
} from "@tiptap/react";
import { FileSymlink, FolderOpen, Loader2, Pencil, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  browseLocalFile,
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
  const [picking, setPicking] = useState(false);
  const pickerRef = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      pickerRef.current?.abort();
    },
    [],
  );
  const browse = async () => {
    if (pickerRef.current || !editor.isEditable) return;
    const controller = new AbortController();
    pickerRef.current = controller;
    setPicking(true);
    setError("");
    try {
      const selectedPath = await browseLocalFile(controller.signal);
      if (
        !selectedPath ||
        controller.signal.aborted ||
        editor.isDestroyed ||
        !editor.isEditable
      )
        return;
      updateAttributes({
        path: selectedPath,
        name:
          label.trim() && label.trim() !== localFileName(path ?? "")
            ? label.trim()
            : localFileName(selectedPath),
      });
      setDraft(selectedPath);
      setEditing(false);
    } catch (failure) {
      if (!controller.signal.aborted)
        setError(
          failure instanceof Error
            ? failure.message
            : "Couldn’t open the file browser.",
        );
    } finally {
      pickerRef.current = null;
      if (!controller.signal.aborted) setPicking(false);
    }
  };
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
        "Enter an absolute path, such as C:/Documents/report.pdf or /home/tom/report.pdf",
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
            if (picking) return;
            if (
              event.key === "Enter" &&
              (event.target as HTMLElement).tagName === "INPUT"
            ) {
              event.preventDefault();
              if (!draft && !path) void browse();
              else save();
            }
            if (event.key === "Escape") {
              if (path) setEditing(false);
              else deleteNode();
            }
          }}
        >
          <strong>{path ? "Edit file link" : "Link a local file"}</strong>
          <button
            type="button"
            className="page-local-file-browse"
            disabled={picking}
            onClick={() => {
              void browse();
            }}
            autoFocus
          >
            {picking ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <FolderOpen className="size-4" aria-hidden="true" />
            )}
            {picking
              ? "Choosing a file…"
              : path
                ? "Choose another file"
                : "Browse files"}
          </button>
          <span className="text-xs text-muted-foreground">
            Choose a file on your computer to link here.
          </span>
          <input
            aria-label="File link label"
            placeholder="Label (optional)"
            value={label}
            disabled={picking}
            onChange={(event) => setLabel(event.target.value)}
          />
          <details className="page-local-file-manual">
            <summary>Enter a path manually</summary>
            <input
              aria-label="Local file path"
              placeholder="C:/Documents/report.pdf or /home/tom/report.pdf"
              value={draft}
              disabled={picking}
              onChange={(event) => setDraft(event.target.value)}
            />
            <button type="button" disabled={picking} onClick={save}>
              Save path
            </button>
          </details>
          {error && (
            <span role="alert" className="text-xs text-destructive">
              {error}
            </span>
          )}
          <span className="flex gap-3">
            {path && (
              <button type="button" disabled={picking} onClick={save}>
                Save label
              </button>
            )}
            <button
              type="button"
              disabled={picking}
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
