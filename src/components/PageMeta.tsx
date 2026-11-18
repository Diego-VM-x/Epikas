import { useEffect } from "react";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "../lib/config";

interface PageMetaProps {
  title?: string;
  description?: string;
  path?: string;
}

/** Ajusta title, description, canonical y Open Graph según la ruta activa. */
export default function PageMeta({ title, description, path = "/" }: PageMetaProps) {
  useEffect(() => {
    const fullTitle = title
      ? `${title} | ${SITE_NAME}`
      : `${SITE_NAME} · Bisutería Católica de Lujo`;
    const desc = description || SITE_DESCRIPTION;
    const url = `${SITE_URL}${path}`;

    document.title = fullTitle;

    const setMeta = (selector: string, attribute: string, value: string) => {
      let element = document.querySelector<HTMLMetaElement>(selector);
      if (!element) {
        element = document.createElement("meta");
        const key = attribute === "property" ? "property" : "name";
        element.setAttribute(key, selector.replace(/^meta\[(?:name|property)="|"\]$/g, ""));
        document.head.appendChild(element);
      }
      element.setAttribute("content", value);
    };

    setMeta('meta[name="description"]', "name", desc);
    setMeta('meta[property="og:title"]', "property", fullTitle);
    setMeta('meta[property="og:description"]', "property", desc);
    setMeta('meta[property="og:url"]', "property", url);
    setMeta('meta[name="twitter:title"]', "name", fullTitle);
    setMeta('meta[name="twitter:description"]', "name", desc);

    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = url;
  }, [title, description, path]);

  return null;
}
