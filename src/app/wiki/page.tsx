import { createElement } from "react";
import Script from "next/script";
import Footer from "@/components/Footer";
import "@/components/utility-pages.css";
import "../../../public/wiki-downloads/catalog.css";

export default function WikiPage() {
  return (
    <div className="knowledge-page wiki-index-page">
      {createElement("cm-wiki-downloads", { native: "" })}
      <noscript>请启用 JavaScript，获取最新资料目录与下载链接。</noscript>
      <Script src="/wiki-downloads/catalog.js" strategy="afterInteractive" />
      <Footer />
    </div>
  );
}
