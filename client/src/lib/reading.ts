import { RefObject, useEffect, useState } from "react";
import { api } from "./api";
import { Heading } from "./markdown";

/** Draws reading progress along the header's stroke and returns the section in view. */
export function useReading(body: RefObject<HTMLElement>, headings: Heading[]) {
  const [active, setActive] = useState<string>();
  useEffect(() => {
    const bar = document.getElementById("progress");
    let frame = 0;
    const update = () => {
      frame = 0;
      if (!body.current) return;
      const { top, height } = body.current.getBoundingClientRect();
      const line = window.innerHeight * 0.4;
      const distance = Math.max(1, height - window.innerHeight * 0.6);
      const done = Math.min(1, Math.max(0, (line - top) / distance));
      if (bar) bar.style.transform = `scaleX(${done})`;
      const passed = headings.filter(
        ({ id }) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < 160
      );
      setActive(passed[passed.length - 1]?.id);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (bar) bar.style.transform = "";
    };
  }, [body, headings]);
  return active;
}

/** Counts one view per article per visit, once someone has stayed long enough to be reading. */
export function useViewCount(slug: string) {
  useEffect(() => {
    const key = `aalekha.viewed.${slug}`;
    if (sessionStorage.getItem(key)) return undefined;
    const timer = setTimeout(() => {
      sessionStorage.setItem(key, "1");
      api(`/articles/${encodeURIComponent(slug)}/view`, { method: "POST" }).catch(() => {});
    }, 8000);
    return () => clearTimeout(timer);
  }, [slug]);
}
