import { BookmarkIcon } from "@heroicons/react/outline";
import { BookmarkIcon as SavedIcon } from "@heroicons/react/solid";
import React from "react";
import toast from "react-hot-toast";
import { useAppDispatch, useAppSelector } from "../app/hooks";
import { toggleSaved } from "../features/reader/readerSlice";

function SaveButton({ slug, title }: { slug: string; title: string }) {
  const dispatch = useAppDispatch();
  const saved = useAppSelector((state) => state.reader.saved.includes(slug));
  const Icon = saved ? SavedIcon : BookmarkIcon;
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={`Save "${title}" for later`}
      title={saved ? "Remove from saved" : "Save for later"}
      className={`icon-btn ${saved ? "text-accent" : "text-muted"}`}
      onClick={() => {
        dispatch(toggleSaved(slug));
        toast.success(saved ? "Removed from saved" : "Saved on this device");
      }}
    >
      <Icon className="h-6 w-6" aria-hidden="true" />
    </button>
  );
}

export default SaveButton;
