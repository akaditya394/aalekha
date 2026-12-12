import React, { useRef, useState } from "react";
import { uploadImage } from "../lib/images";
import { Cover as CoverType } from "../types";
import Cover from "./Cover";
import Field from "./Field";

type Props = { cover: CoverType | null; errors: Record<string, string>; onChange: (cover: CoverType | null) => void };

function CoverField({ cover, errors, onChange }: Props) {
  const picker = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");

  const upload = async (file: File) => {
    setBusy(true);
    setFailure("");
    try {
      onChange({ alt: "", caption: cover?.caption || "", url: await uploadImage(file) });
    } catch (error) {
      setFailure((error as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <p className="mb-1.5 font-semibold">Cover image</p>
      {cover && (
        <div className="mb-3">
          <Cover key={cover.url} cover={cover} decorative sizes="320px" />
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-line" disabled={busy} onClick={() => picker.current?.click()}>
          {busy ? "Uploading…" : cover ? "Replace" : "Choose an image"}
        </button>
        {cover && (
          <button type="button" className="btn btn-quiet" onClick={() => onChange(null)}>
            Remove
          </button>
        )}
      </div>
      <input
        ref={picker}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) upload(file);
        }}
      />
      {(failure || errors.cover) && (
        <p role="alert" className="mt-2 font-semibold text-accent">
          {failure || errors.cover}
        </p>
      )}
      {cover && (
        <div className="mt-5 space-y-5">
          <Field
            id="cover-alt"
            label="Description"
            hint="Read aloud to people who can't see the image."
            error={errors.coverAlt}
          >
            <input
              className="field"
              maxLength={240}
              value={cover.alt}
              onChange={(event) => onChange({ ...cover, alt: event.target.value })}
            />
          </Field>
          <Field id="cover-caption" label="Caption" hint="Optional. Shown under the image.">
            <input
              className="field"
              maxLength={240}
              value={cover.caption}
              onChange={(event) => onChange({ ...cover, caption: event.target.value })}
            />
          </Field>
        </div>
      )}
    </div>
  );
}

export default CoverField;
