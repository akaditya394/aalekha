import { useEffect } from "react";

const SITE_NAME = "Aalekha";
export const HOME_TITLE = "Aalekha: essays, stories and ideas";
export const DESCRIPTION =
  "Aalekha is an open journal for essays, stories and ideas, with a private notebook behind it.";
// The server that sends the page knows its public address; otherwise it is set at build time.
const served = document.querySelector<HTMLMetaElement>('meta[name="site-url"]')?.content;
export const SITE_URL = (served || process.env.REACT_APP_SITE_URL || window.location.origin).replace(/\/+$/, "");

type Meta = {
  title: string;
  description?: string;
  image?: string;
  type?: "website" | "article";
  noindex?: boolean;
  jsonLd?: object;
};

const setTag = (selector: string, create: () => HTMLElement, attribute: string, value?: string) => {
  let element = document.head.querySelector<HTMLElement>(selector);
  if (!value) {
    element?.remove();
    return;
  }
  if (!element) {
    element = create();
    document.head.appendChild(element);
  }
  element.setAttribute(attribute, value);
};

const setMeta = (attribute: "name" | "property", key: string, value?: string) =>
  setTag(
    `meta[${attribute}="${key}"]`,
    () => {
      const element = document.createElement("meta");
      element.setAttribute(attribute, key);
      return element;
    },
    "content",
    value
  );

export function useMeta({ title, description = DESCRIPTION, image, type = "website", noindex, jsonLd }: Meta) {
  const structured = jsonLd ? JSON.stringify(jsonLd) : "";
  useEffect(() => {
    const url = `${SITE_URL}${window.location.pathname}`;
    document.title = title === HOME_TITLE ? title : `${title} · ${SITE_NAME}`;
    setMeta("name", "description", description);
    setMeta("name", "robots", noindex ? "noindex" : undefined);
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", description);
    setMeta("property", "og:type", type);
    setMeta("property", "og:url", url);
    setMeta("property", "og:image", image || `${SITE_URL}/og.png`);
    const canonical = () => Object.assign(document.createElement("link"), { rel: "canonical" });
    setTag('link[rel="canonical"]', canonical, "href", noindex ? undefined : url);

    document.getElementById("json-ld")?.remove();
    if (structured) {
      const script = document.createElement("script");
      script.id = "json-ld";
      script.type = "application/ld+json";
      script.textContent = structured;
      document.head.appendChild(script);
    }
  }, [title, description, image, type, noindex, structured]);
}
