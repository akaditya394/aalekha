import React, { ReactNode, useEffect, useRef, useState } from "react";

type Props = {
  title: string;
  children: ReactNode;
  confirm: string;
  onConfirm: () => Promise<void> | void;
  onClose: () => void;
};

function ConfirmDialog({ title, children, confirm, onConfirm, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);

  // showModal gives the focus trap, Escape handling and inert background natively.
  useEffect(() => dialog.current?.showModal(), []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="confirm-title"
      onClose={onClose}
      className="w-[min(28rem,calc(100vw-2.5rem))] border-t-[6px] border-accent bg-surface p-6 text-ink sm:p-7"
    >
      <h2 id="confirm-title" className="title text-2xl">
        {title}
      </h2>
      <div className="mt-3 text-muted">{children}</div>
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button type="button" className="btn btn-line" onClick={() => dialog.current?.close()}>
          Cancel
        </button>
        <button
          type="button"
          className="btn bg-accent text-paper hover:bg-ink"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await onConfirm();
            dialog.current?.close();
          }}
        >
          {confirm}
        </button>
      </div>
    </dialog>
  );
}

export default ConfirmDialog;
