import { useMemo } from "react";
import { sanitizeLearningHtml } from "../lib/contentSecurity.js";

export default function SafeHtml({ html, className = "" }) {
  const safeHtml = useMemo(() => sanitizeLearningHtml(html), [html]);
  return <div className={className} dangerouslySetInnerHTML={{ __html: safeHtml }} />;
}
