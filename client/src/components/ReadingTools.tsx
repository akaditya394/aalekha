import { LinkIcon, ShareIcon } from "@heroicons/react/outline";
import React from "react";
import toast from "react-hot-toast";
import { useAppDispatch, useAppSelector } from "../app/hooks";
import { setTextSize, TextSize } from "../features/reader/readerSlice";
import { articlePath } from "../lib/format";
import { SITE_URL } from "../lib/meta";
import Menu, { menuItem } from "./Menu";
import SaveButton from "./SaveButton";
import Segmented from "./Segmented";
import ThemeChoice from "./ThemeChoice";

type Props = { slug: string; title: string };

const SIZES: { value: TextSize; label: string }[] = [
  { value: "small", label: "Small" },
  { value: "medium", label: "Medium" },
  { value: "large", label: "Large" },
];

export function ShareMenu({ slug, title }: Props) {
  const url = `${SITE_URL}${articlePath(slug)}`;
  const text = encodeURIComponent(title);
  const link = encodeURIComponent(url);
  const networks = [
    ["WhatsApp", `https://wa.me/?text=${text}%20${link}`],
    ["X", `https://x.com/intent/post?text=${text}&url=${link}`],
    ["LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${link}`],
  ];
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
    } catch {
      toast.error("Your browser didn't allow copying. You can copy the address bar instead.");
    }
  };
  return (
    <Menu label="Share" button={<ShareIcon className="h-6 w-6" aria-hidden="true" />} buttonClass="icon-btn text-muted">
      {(close) => (
        <div onClick={close}>
          <button type="button" className={menuItem} onClick={copy}>
            <LinkIcon className="h-5 w-5" aria-hidden="true" />
            Copy link
          </button>
          {typeof navigator.share === "function" && (
            <button type="button" className={menuItem} onClick={() => navigator.share({ title, url }).catch(() => {})}>
              <ShareIcon className="h-5 w-5" aria-hidden="true" />
              Share with an app
            </button>
          )}
          {networks.map(([name, href]) => (
            <a key={name} href={href} target="_blank" rel="noopener noreferrer" className={menuItem}>
              {name}
            </a>
          ))}
          <a href={`mailto:?subject=${text}&body=${link}`} className={menuItem}>
            Email
          </a>
        </div>
      )}
    </Menu>
  );
}

function ReadingTools({ slug, title }: Props) {
  const dispatch = useAppDispatch();
  const size = useAppSelector((state) => state.reader.textSize);
  return (
    <div className="no-print -ml-2.5 flex items-center sm:ml-0">
      <Menu
        label="Reading settings"
        button={
          <span className="text-xl font-semibold" aria-hidden="true">
            Aa
          </span>
        }
        buttonClass="icon-btn text-muted"
        panelClass="left-0 sm:left-auto sm:right-0"
      >
        {() => (
          <div className="w-64 space-y-4 px-4 py-2">
            <Segmented
              legend="Text size"
              options={SIZES}
              value={size}
              onChange={(value) => dispatch(setTextSize(value))}
            />
            <ThemeChoice />
          </div>
        )}
      </Menu>
      <SaveButton slug={slug} title={title} />
      <ShareMenu slug={slug} title={title} />
    </div>
  );
}

export default ReadingTools;
