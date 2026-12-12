import { LinkIcon, PhotographIcon } from "@heroicons/react/outline";
import React, { ClipboardEvent, DragEvent, KeyboardEvent, ReactNode, useRef } from "react";
import toast from "react-hot-toast";
import { uploadImage } from "../lib/images";

/** Goes through the browser's own editing command, so Ctrl+Z undoes toolbar actions too. */
const insert = (field: HTMLTextAreaElement, text: string, start: number, end: number) => {
  field.focus();
  field.setSelectionRange(start, end);
  if (document.execCommand("insertText", false, text)) return;
  field.setRangeText(text, start, end, "end");
  field.dispatchEvent(new Event("input", { bubbles: true }));
};

const wrap = (field: HTMLTextAreaElement, before: string, after: string, placeholder: string) => {
  const { selectionStart: start, selectionEnd: end, value } = field;
  const selected = value.slice(start, end);
  const wrapped = value.slice(start - before.length, start) === before && value.slice(end, end + after.length) === after;
  if (selected && wrapped) {
    insert(field, selected, start - before.length, end + after.length);
    field.setSelectionRange(start - before.length, end - before.length);
    return;
  }
  const text = selected || placeholder;
  insert(field, before + text + after, start, end);
  field.setSelectionRange(start + before.length, start + before.length + text.length);
};

const prefix = (field: HTMLTextAreaElement, mark: (index: number) => string, pattern: RegExp) => {
  const { value, selectionStart, selectionEnd } = field;
  const start = value.lastIndexOf("\n", selectionStart - 1) + 1;
  const next = value.indexOf("\n", selectionEnd);
  const end = next === -1 ? value.length : next;
  const lines = value.slice(start, end).split("\n");
  const marked = lines.every((line) => pattern.test(line));
  const text = lines.map((line, index) => (marked ? line.replace(pattern, "") : mark(index) + line)).join("\n");
  insert(field, text, start, end);
  if (lines.length > 1) field.setSelectionRange(start, start + text.length);
};

const link = (field: HTMLTextAreaElement) => {
  const { selectionStart: start, selectionEnd: end, value } = field;
  const text = value.slice(start, end) || "link text";
  insert(field, `[${text}](https://)`, start, end);
  // Leaves the address selected, ready to be typed or pasted over.
  field.setSelectionRange(start + text.length + 3, start + text.length + 11);
};

const ACTIONS: { label: string; icon: ReactNode; run: (field: HTMLTextAreaElement) => void }[] = [
  { label: "Bold (Ctrl+B)", icon: <b>B</b>, run: (field) => wrap(field, "**", "**", "bold text") },
  { label: "Italic (Ctrl+I)", icon: <i className="font-text">I</i>, run: (field) => wrap(field, "*", "*", "italic text") },
  { label: "Heading", icon: "H2", run: (field) => prefix(field, () => "## ", /^## /) },
  { label: "Subheading", icon: "H3", run: (field) => prefix(field, () => "### ", /^### /) },
  {
    label: "Quote",
    icon: <span className="relative top-1 font-text text-2xl leading-none">“</span>,
    run: (field) => prefix(field, () => "> ", /^> /),
  },
  { label: "Bulleted list", icon: "•–", run: (field) => prefix(field, () => "- ", /^- /) },
  { label: "Numbered list", icon: "1.", run: (field) => prefix(field, (index) => `${index + 1}. `, /^\d+\. /) },
  { label: "Link (Ctrl+K)", icon: <LinkIcon className="h-5 w-5" aria-hidden="true" />, run: link },
];

// Narrower on phones, so the whole set fits without scrolling.
const toolClass =
  "inline-flex h-11 min-w-0 flex-1 items-center justify-center transition-colors hover:text-accent sm:w-11 sm:flex-none";

export function useMarkdownTools() {
  const field = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);

  const addImage = async (file: File) => {
    const status = toast.loading("Adding image…");
    try {
      const url = await uploadImage(file);
      const target = field.current;
      if (!target) return;
      const { selectionEnd: at, value } = target;
      const lead = at === 0 || value.slice(0, at).endsWith("\n\n") ? "" : value[at - 1] === "\n" ? "\n" : "\n\n";
      const placeholder = "Describe this image";
      insert(target, `${lead}![${placeholder}](${url})\n\n`, at, at);
      const start = at + lead.length + 2;
      target.setSelectionRange(start, start + placeholder.length);
      toast.success("Image added. Now describe it for readers who can't see it.", { id: status, duration: 5000 });
    } catch (error) {
      toast.error((error as Error).message, { id: status });
    }
  };

  const toolbar = (
    <div role="group" aria-label="Formatting" className="-mx-2 flex">
      {ACTIONS.map(({ label, icon, run }) => (
        <button
          key={label}
          type="button"
          className={`${toolClass} text-lg font-semibold`}
          aria-label={label}
          title={label}
          // Keeps the text selection while the button is pressed.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => field.current && run(field.current)}
        >
          {icon}
        </button>
      ))}
      <button
        type="button"
        className={toolClass}
        aria-label="Add an image"
        title="Add an image"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => picker.current?.click()}
      >
        <PhotographIcon className="h-6 w-6" aria-hidden="true" />
      </button>
      <input
        ref={picker}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) addImage(file);
        }}
      />
    </div>
  );

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey) return;
    const index = { b: 0, i: 1, k: 7 }[event.key.toLowerCase()];
    if (index === undefined) return;
    event.preventDefault();
    ACTIONS[index].run(event.currentTarget);
  };
  const takeImage = (event: ClipboardEvent | DragEvent, files: FileList) => {
    const file = Array.from(files).find((item) => item.type.startsWith("image/"));
    if (!file) return;
    event.preventDefault();
    addImage(file);
  };
  const bodyProps = {
    ref: field,
    onKeyDown,
    onPaste: (event: ClipboardEvent<HTMLTextAreaElement>) => takeImage(event, event.clipboardData.files),
    onDrop: (event: DragEvent<HTMLTextAreaElement>) => takeImage(event, event.dataTransfer.files),
  };
  return { toolbar, bodyProps };
}
