import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { resolveBreadcrumb } from "../lib/breadcrumbs";
import { setPageTitle } from "../lib/documentTitle";
import { pageMetaFor } from "../lib/pageMeta";
import { usePageChromeStore } from "./usePageChrome";

function setMeta(attribute: "name" | "property", key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute("content", content);
}

/** Título de la pestaña y metadatos de la vista actual, tomados de la misma ruta que el breadcrumb. */
export function usePageMeta() {
  const { pathname } = useLocation();
  const { dynamicLabel } = usePageChromeStore();

  useEffect(() => {
    const { title, description } = pageMetaFor(resolveBreadcrumb(pathname, dynamicLabel));
    setPageTitle(title);
    setMeta("name", "description", description);
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", description);
  }, [pathname, dynamicLabel]);

  useEffect(() => () => setPageTitle(null), []);
}
