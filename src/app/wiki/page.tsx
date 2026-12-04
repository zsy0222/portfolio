"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Footer from "@/components/Footer";
import "@/components/utility-pages.css";
import PasswordField from "@/components/PasswordField";
import Icon from "@/components/Icon";
import ArticleReader from "@/components/ArticleReader";
import ZoomableImage from "@/components/ZoomableImage";

interface WikiPageItem {
  id: number;
  slug: string;
  title: string;
  sectionId: number;
  sectionName: string;
  sectionSlug: string;
}

interface WikiSection {
  id: number;
  slug: string;
  name: string;
  pageCount: number;
}

interface WikiReadme {
  title: string;
  content: string;
}

const FALLBACK_SECTIONS: WikiSection[] = [
  { id: 1, slug: "frontend", name: "Frontend", pageCount: 3 },
  { id: 2, slug: "ai-agent", name: "AI Agent", pageCount: 3 },
  { id: 3, slug: "paper", name: "Paper", pageCount: 2 },
  { id: 4, slug: "project-record", name: "Project Record", pageCount: 2 },
  { id: 5, slug: "career", name: "Career", pageCount: 2 },
  { id: 6, slug: "misc", name: "Misc", pageCount: 2 },
];

const FALLBACK_PAGES: WikiPageItem[] = [
  { id: 1, slug: "next-notes", title: "Next.js Notes", sectionId: 1, sectionName: "Frontend", sectionSlug: "frontend" },
  { id: 2, slug: "vercel-deploy", title: "Vercel Deploy", sectionId: 1, sectionName: "Frontend", sectionSlug: "frontend" },
  { id: 3, slug: "css-template", title: "CSS Template", sectionId: 1, sectionName: "Frontend", sectionSlug: "frontend" },
  { id: 4, slug: "agents-md-spec", title: "AGENTS.md Spec", sectionId: 2, sectionName: "AI Agent", sectionSlug: "ai-agent" },
  { id: 5, slug: "rag-practice", title: "RAG Practice", sectionId: 2, sectionName: "AI Agent", sectionSlug: "ai-agent" },
  { id: 6, slug: "multi-agent-design", title: "Multi-Agent Design", sectionId: 2, sectionName: "AI Agent", sectionSlug: "ai-agent" },
  { id: 7, slug: "ai-product-papers", title: "AI Product Papers", sectionId: 3, sectionName: "Paper", sectionSlug: "paper" },
  { id: 8, slug: "quantitative-analysis-notes", title: "Quantitative Analysis Notes", sectionId: 3, sectionName: "Paper", sectionSlug: "paper" },
  { id: 9, slug: "portfolio-build-log", title: "Portfolio Build Log", sectionId: 4, sectionName: "Project Record", sectionSlug: "project-record" },
  { id: 10, slug: "git-operation-standard", title: "Git Operation Standard", sectionId: 4, sectionName: "Project Record", sectionSlug: "project-record" },
  { id: 11, slug: "resume-template", title: "Resume Template", sectionId: 5, sectionName: "Career", sectionSlug: "career" },
  { id: 12, slug: "job-match-logic", title: "Job Match Logic", sectionId: 5, sectionName: "Career", sectionSlug: "career" },
  { id: 13, slug: "npm-npx-diff", title: "npm vs npx", sectionId: 6, sectionName: "Misc", sectionSlug: "misc" },
  { id: 14, slug: "cloudbase-free-rule", title: "Cloudbase Free Rule", sectionId: 6, sectionName: "Misc", sectionSlug: "misc" },
];

async function verifyPassword(password: string): Promise<boolean> {
  try {
    const res = await fetch("/api/auth/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (res.ok) {
      const data = await res.json();
      return data.ok;
    }
  } catch { /* fall through */ }
  return false;
}

// ── Simple markdown to JSX converter ──────────────────────────────────
function renderMarkdown(md: string): React.ReactNode[] {
  const lines = md.split("\n");
  const nodes: React.ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Empty line → skip
    if (!line.trim()) {
      i++;
      continue;
    }

    // Markdown table: consecutive lines starting with |
    if (line.trim().startsWith("|") && lines[i + 1]?.trim().startsWith("|")) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        tableLines.push(lines[i].trim());
        i++;
      }
      // Parse: skip separator line (second line with ---)
      const headerLine = tableLines[0];
      const bodyLines = tableLines.filter((_, idx) => idx !== 1 && !/^\|[-:\s|]+\|$/.test(_));
      const toCells = (l: string) => l.replace(/^\||\|$/g, "").split("|").map((c) => c.trim());

      nodes.push(
        <div key={key++} className="overflow-x-auto my-4 border border-line rounded-lg">
          <table className="w-full text-[16px] text-lead">
            <thead>
              <tr className="border-b border-line bg-card/50">
                {toCells(headerLine).map((c, ci) => (
                  <th key={ci} className="px-4 py-2.5 text-left font-semibold text-ink">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bodyLines.map((row, ri) => (
                <tr key={ri} className="border-b border-line last:border-none">
                  {toCells(row).map((c, ci) => (
                    <td key={ci} className="px-4 py-2.5">{c}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Heading ##
    if (line.startsWith("## ")) {
      nodes.push(
        <h2 key={key++} className="text-[28px] font-semibold text-ink mt-10 mb-3">
          {line.slice(3)}
        </h2>
      );
      i++;
      continue;
    }

    // Sub-heading ### or （一） style → same size as body
    if (line.startsWith("### ") || /^（[一二三四五六七]）/.test(line.trim())) {
      nodes.push(
        <h4 key={key++} className="text-[18px] font-semibold text-ink mt-6 mb-1">
          {line.startsWith("### ") ? line.slice(4) : line.trim()}
        </h4>
      );
      i++;
      continue;
    }

    // Collect paragraph: consecutive non-empty, non-heading lines
    let para = "";
    while (i < lines.length && lines[i].trim() && !lines[i].startsWith("## ") && !lines[i].startsWith("### ")) {
      para += (para ? " " : "") + lines[i].trim();
      i++;
    }
    if (!para) { i++; continue; }

    // Render inline: **bold**, [text](url), plain text
    const parts: Array<{ type: "text" | "bold" | "link" | "image"; text: string; url?: string }> = [];

    // Split by bold markers first
    const boldSplit = para.split(/(\*\*[^*]+\*\*)/g);
    for (const seg of boldSplit) {
      if (seg.startsWith("**") && seg.endsWith("**")) {
        parts.push({ type: "bold", text: seg.slice(2, -2) });
      } else {
        // Further split by [text](url) links
        let m;
        let sIdx = 0;
        const linkRegex = /(!?)\[([^\]]*)\]\(([^)]+)\)/g;
        while ((m = linkRegex.exec(seg)) !== null) {
          if (m.index > sIdx) parts.push({ type: "text", text: seg.slice(sIdx, m.index) });
          parts.push({ type: m[1] ? "image" : "link", text: m[2], url: m[3] });
          sIdx = m.index + m[0].length;
        }
        if (sIdx < seg.length) parts.push({ type: "text", text: seg.slice(sIdx) });
      }
    }

    const children = parts.map((part, pi) => {
      if (part.type === "bold") {
        return <strong key={pi} className="font-semibold text-ink">{part.text}</strong>;
      }
      if (part.type === "image") return <ZoomableImage key={pi} src={part.url} alt={part.text} />;
      if (part.type === "link") {
        const isDownload = /\.(pdf|docx|doc|xlsx|xls|pptx|ppt)$/i.test(part.url || "");
        return <a key={pi} href={part.url} target={part.url?.startsWith("#") ? undefined : "_blank"} rel="noopener noreferrer" download={isDownload || undefined} className={isDownload ? "text-[17px] font-medium text-lead hover:text-accent hover:underline underline-offset-4 transition-colors" : "ui-control inline-flex items-center gap-1.5 px-4 py-2 bg-accent/10 border border-accent/30 text-[17px] font-medium text-accent hover:bg-accent hover:text-white transition-colors"}>{part.text}{!isDownload && !part.url?.startsWith("#") && <Icon name="arrow-up-right" />}</a>;
      }
      return part.text;
    });

    nodes.push(
      <p key={key++} className="text-[18px] font-medium text-lead leading-[1.8] mb-4">
        {children}
      </p>
    );
  }

  return nodes;
}

// ── Component ──────────────────────────────────────────────────────────
export default function WikiPage() {
  const [authed, setAuthed] = useState(() => {
    if (typeof window === "undefined") return false;
    return sessionStorage.getItem("wiki-auth") === "true";
  });
  const [input, setInput] = useState("");
  const [error, setError] = useState(false);
  const [sections, setSections] = useState<WikiSection[]>([]);
  const [pages, setPages] = useState<WikiPageItem[]>([]);
  const [readme, setReadme] = useState<WikiReadme | null>(null);
  const [readmeOpen, setReadmeOpen] = useState(false);
  const [studyGuide, setStudyGuide] = useState<WikiReadme | null>(null);
  const [expandedSg, setExpandedSg] = useState(false);
  const [macroGuide, setMacroGuide] = useState<WikiReadme | null>(null);
  const [expandedMg, setExpandedMg] = useState(false);
  const [microGuide, setMicroGuide] = useState<WikiReadme | null>(null);
  const [expandedMig, setExpandedMig] = useState(false);
  const [peGuide, setPeGuide] = useState<WikiReadme | null>(null);
  const [expandedPe, setExpandedPe] = useState(false);
  const [engGuide, setEngGuide] = useState<WikiReadme | null>(null);
  const [expandedEng, setExpandedEng] = useState(false);

  useEffect(() => {
    fetch("/api/wiki/sections")
      .then((r) => r.json())
      .then((data) => setSections(data.length ? data : FALLBACK_SECTIONS))
      .catch(() => setSections(FALLBACK_SECTIONS));
    fetch("/api/wiki/pages")
      .then((r) => r.json())
      .then((data) => setPages(data.length ? data : FALLBACK_PAGES))
      .catch(() => setPages(FALLBACK_PAGES));
    // Fetch README page specifically
    fetch("/api/wiki/pages/freshman-experience-summary")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (data && data.content) setReadme(data); })
      .catch(() => {});
    // Fetch Study Guide
    fetch("/api/wiki/pages/calculus-1-readme")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (data && data.content) setStudyGuide(data); })
      .catch(() => {});
    // Fetch Macro Study Guide
    fetch("/api/wiki/pages/macro-readme-index")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (data && data.content) setMacroGuide(data); })
      .catch(() => {});
    // Fetch Micro Study Guide
    fetch("/api/wiki/pages/micro-readme-index")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (data && data.content) setMicroGuide(data); })
      .catch(() => {});
    // Fetch PE Study Guide
    fetch("/api/wiki/pages/pe-readme-index")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (data && data.content) setPeGuide(data); })
      .catch(() => {});
    // Fetch English Study Guide
    fetch("/api/wiki/pages/eng-readme-index")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (data && data.content) setEngGuide(data); })
      .catch(() => {});
  }, []);

  const pagesBySection: Record<number, WikiPageItem[]> = {};
  for (const p of pages) {
    if (p.sectionSlug === "nju-guides") continue; // skip README section, shown above
    if (!pagesBySection[p.sectionId]) pagesBySection[p.sectionId] = [];
    pagesBySection[p.sectionId].push(p);
  }

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(false);
    try {
      const ok = await verifyPassword(input);
      if (ok) {
        setAuthed(true);
        sessionStorage.setItem("wiki-auth", "true");
        setInput("");
      } else {
        setError(true);
      }
    } catch {
      setError(true);
    }
  };

  return (
    <div className="knowledge-page wiki-index-page">
      {/* ── Header ── */}
      <section className="knowledge-intro">
        <div className="text-[20px] font-medium tracking-[0.16em] uppercase text-muted mb-6">
          Wiki
        </div>
        <h1 className="text-[56px] font-light text-ink leading-[1.2] mb-5" style={{ textWrap: "balance" }}>
          Knowledge <span className="text-accent font-semibold">base</span>.
        </h1>
        <p className="text-[24px] font-medium text-lead leading-[1.6] max-w-[520px]">
          Personal notes, snippets, references, and decisions.{" "}
          <Link href="/wiki/ask" className="text-accent hover:underline">
            Ask the knowledge base <Icon name="arrow-right" />
          </Link>
        </p>
        {!authed && (
          <p className="text-[18px] text-muted mt-4">
            Password required to unlock content.
          </p>
        )}
      </section>

      {/* ── Password gate ── */}
      {!authed && (
        <section className="knowledge-gate">
          <form onSubmit={handleUnlock} className="ui-unlock-form">
            <PasswordField value={input} onChange={(value) => { setInput(value); setError(false); }} error={error} />
            <button
              type="submit"
              className="text-[16px] font-medium text-muted hover:text-accent transition-colors"
            >
              Unlock <Icon name="arrow-right" />
            </button>
          </form>
        </section>
      )}

      {/* ── README: Featured article (collapsible) ── */}
      {readme && (
        <section className="knowledge-section">
          <button
            onClick={() => setReadmeOpen((prev) => !prev)}
            className="wiki-readme-toggle flex items-center gap-3 text-left w-full cursor-pointer bg-transparent border-none p-0"
          >
            <span className="text-[16px] font-medium tracking-[0.14em] uppercase text-muted">
              README
            </span>
            <h2 className="text-[36px] font-light text-ink group-hover:text-accent transition-colors">
              {readme.title}
            </h2>
            <span className={`text-[28px] text-ink/40 hover:text-accent ml-auto transition-transform duration-300 ${readmeOpen ? "rotate-90" : ""}`} title={readmeOpen ? "Collapse" : "Expand"}>
              <Icon name="chevron-right" />
            </span>
          </button>
          {readmeOpen && (
            <div className="wiki-readme-body mt-10">
              <ArticleReader>{renderMarkdown(readme.content)}</ArticleReader>
            </div>
          )}
        </section>
      )}

      {/* ── Sections & pages ── */}
      <section className="knowledge-section">
        <div className="flex flex-col gap-12">
          {sections.length === 0 ? (
            <div className="text-[20px] text-muted">Loading...</div>
          ) : (
            (() => {
                const filtered = sections.filter((s) => s.slug !== "nju-guides" && !s.slug.startsWith("macro-") && !s.slug.startsWith("micro-") && !s.slug.startsWith("pe-") && !s.slug.startsWith("eng-"));
                const calcSections = filtered.filter((s) => s.slug.startsWith("calculus-"));
                const macroSections = sections.filter((s) => s.slug.startsWith("macro-"));
                const microSections = sections.filter((s) => s.slug.startsWith("micro-"));
                const peSections = sections.filter((s) => s.slug.startsWith("pe-"));
                const engSections = sections.filter((s) => s.slug.startsWith("eng-"));
                const otherSections = filtered.filter((s) => !s.slug.startsWith("calculus-"));

                const calcNotes = calcSections.filter((s) => s.slug.endsWith("-notes"));
                const calcTop = calcSections.filter((s) => !s.slug.endsWith("-notes") && s.slug !== "calculus-1-notes" && s.slug !== "calculus-2-notes");

                const calc1 = calcNotes.find((s) => s.slug === "calculus-1-notes");
                const calc2 = calcNotes.find((s) => s.slug === "calculus-2-notes");

                const renderSection = (section: WikiSection) => {
                  const sectionPages = pagesBySection[section.id] || [];
                  const isSG = section.slug === "calculus-readme";
                  return (
                    <div key={section.slug}>
                      {isSG ? (
                        authed ? (
                        <button
                          onClick={() => setExpandedSg((prev) => !prev)}
                          className="text-left w-full cursor-pointer bg-transparent border-none p-0 mb-4 group"
                        >
                          <div className="flex items-center gap-3">
                            <span className="text-[16px] font-medium tracking-[0.14em] uppercase text-muted">Study Guide</span>
                            <Icon name="chevron-right" className={`text-ink/40 group-hover:text-accent ml-auto transition-transform duration-300 ${expandedSg ? "rotate-90" : ""}`} />
                          </div>
                          <div className="text-[24px] font-light text-ink mt-1">微积分学科指导</div>
                        </button>
                        ) : null
                      ) : (
                        <div className="text-[16px] font-medium tracking-[0.1em] uppercase text-muted mb-2 flex items-center gap-2">
                          {section.name.replace("Calculus I — ", "").replace("Calculus II — ", "")}
                          <span className="text-[14px] text-muted/60">{sectionPages.length}</span>
                        </div>
                      )}
                      {isSG && authed && expandedSg && studyGuide && (
                        <div className="mb-8 pb-8 border-b border-line max-w-[760px]">
                          {renderMarkdown(studyGuide.content)}
                        </div>
                      )}
                      {!isSG && (
                      <div className="flex flex-col">
                        {sectionPages.length > 0 ? (
                          sectionPages.map((item, idx) => (
                            <div key={item.slug} className={`py-2.5 ${idx < sectionPages.length - 1 ? "border-b border-line" : ""}`}>
                              {authed ? (
                                <Link href={`/wiki/${item.slug}`} className="text-[20px] font-medium text-lead hover:text-accent transition-colors">
                                  {item.title}
                                </Link>
                              ) : (
                                <span className="text-[20px] font-medium text-muted cursor-default">{item.slug}.md</span>
                              )}
                            </div>
                          ))
                        ) : (
                          <span className="text-[18px] text-muted/50 italic">No pages yet</span>
                        )}
                      </div>
                      )}
                    </div>
                  );
                };

                return (
                  <>
                    {macroSections.length > 0 && (
                      <div>
                        <div className="text-[24px] font-semibold text-ink mb-2">Macroeconomics</div>
                        <div className="text-[18px] text-muted mb-8">宏观经济学</div>
                        <div className="wiki-subject-group ml-4 pl-6 border-l-2 border-line flex flex-col gap-4">
                          {/* Macro Study Guide (collapsible inline) */}
                          {(() => {
                            const mgSection = macroSections.find((s) => s.slug === "macro-readme");
                            if (mgSection && authed) {
                              return (
                                <div>
                                  <button
                                    onClick={() => setExpandedMg((prev) => !prev)}
                                    className="text-left w-full cursor-pointer bg-transparent border-none p-0 mb-4 group"
                                  >
                                    <div className="flex items-center gap-3">
                                      <span className="text-[16px] font-medium tracking-[0.14em] uppercase text-muted">Study Guide</span>
                            <Icon name="chevron-right" className={`text-ink/40 group-hover:text-accent ml-auto transition-transform duration-300 ${expandedMg ? "rotate-90" : ""}`} />
                                    </div>
                                    <div className="text-[24px] font-light text-ink mt-1">宏观经济学学科指导</div>
                                  </button>
                                  {expandedMg && macroGuide && (
                                    <div className="mb-8 pb-8 border-b border-line max-w-[760px]">
                                      {renderMarkdown(macroGuide.content)}
                                    </div>
                                  )}
                                </div>
                              );
                            }
                            return null;
                          })()}
                          {macroSections.filter((s) => s.slug !== "macro-readme").map(renderSection)}
                        </div>
                      </div>
                    )}
                    {/* Microeconomics group */}
                    {microSections.length > 0 && (
                      <div>
                        <div className="text-[24px] font-semibold text-ink mb-2">Microeconomics</div>
                        <div className="text-[18px] text-muted mb-8">微观经济学</div>
                        <div className="wiki-subject-group ml-4 pl-6 border-l-2 border-line flex flex-col gap-4">
                          {(() => {
                            const mgSection = microSections.find((s) => s.slug === "micro-readme");
                            if (mgSection && authed) {
                              return (
                                <div>
                                  <button
                                    onClick={() => setExpandedMig((prev) => !prev)}
                                    className="text-left w-full cursor-pointer bg-transparent border-none p-0 mb-4 group"
                                  >
                                    <div className="flex items-center gap-3">
                                      <span className="text-[16px] font-medium tracking-[0.14em] uppercase text-muted">Study Guide</span>
                            <Icon name="chevron-right" className={`text-ink/40 group-hover:text-accent ml-auto transition-transform duration-300 ${expandedMig ? "rotate-90" : ""}`} />
                                    </div>
                                    <div className="text-[24px] font-light text-ink mt-1">微观经济学学科指导</div>
                                  </button>
                                  {expandedMig && microGuide && (
                                    <div className="mb-8 pb-8 border-b border-line max-w-[760px]">
                                      {renderMarkdown(microGuide.content)}
                                    </div>
                                  )}
                                </div>
                              );
                            }
                            return null;
                          })()}
                          {microSections.filter((s) => s.slug !== "micro-readme").map(renderSection)}
                        </div>
                      </div>
                    )}
                    {/* Political Economics group */}
                    {peSections.length > 0 && (
                      <div>
                        <div className="text-[24px] font-semibold text-ink mb-2">Political Economics</div>
                        <div className="text-[18px] text-muted mb-8">政治经济学</div>
                        <div className="wiki-subject-group ml-4 pl-6 border-l-2 border-line flex flex-col gap-4">
                          {(() => {
                            const pg = peSections.find((s) => s.slug === "pe-readme");
                            if (pg) {
                              return (
                                <div>
                                  <button
                                    onClick={() => setExpandedPe((prev) => !prev)}
                                    className="text-left w-full cursor-pointer bg-transparent border-none p-0 mb-4 group"
                                  >
                                    <div className="flex items-center gap-3">
                                      <span className="text-[16px] font-medium tracking-[0.14em] uppercase text-muted">Study Guide</span>
                            <Icon name="chevron-right" className={`text-ink/40 group-hover:text-accent ml-auto transition-transform duration-300 ${expandedPe ? "rotate-90" : ""}`} />
                                    </div>
                                    <div className="text-[24px] font-light text-ink mt-1">政治经济学学科指导</div>
                                  </button>
                                  {expandedPe && peGuide && (
                                    <div className="mb-8 pb-8 border-b border-line max-w-[760px]">
                                      {renderMarkdown(peGuide.content)}
                                    </div>
                                  )}
                                </div>
                              );
                            }
                            return null;
                          })()}
                          {peSections.filter((s) => s.slug !== "pe-readme").map(renderSection)}
                        </div>
                      </div>
                    )}
                    {/* English group */}
                    {engSections.length > 0 && (
                      <div>
                        <div className="text-[24px] font-semibold text-ink mb-2">English</div>
                        <div className="text-[18px] text-muted mb-8">英语</div>
                        <div className="wiki-subject-group ml-4 pl-6 border-l-2 border-line flex flex-col gap-4">
                          {(() => {
                            const eg = engSections.find((s) => s.slug === "eng-readme");
                            if (eg) {
                              return (
                                <div>
                                  <button
                                    onClick={() => setExpandedEng((prev) => !prev)}
                                    className="text-left w-full cursor-pointer bg-transparent border-none p-0 mb-2 group"
                                  >
                                    <div className="flex items-center gap-3">
                                      <span className="text-[16px] font-medium tracking-[0.1em] uppercase text-muted">Study Guide</span>
                            <Icon name="chevron-right" className={`text-ink/40 group-hover:text-accent ml-auto transition-transform duration-300 ${expandedEng ? "rotate-90" : ""}`} />
                                    </div>
                                    <div className="text-[24px] font-light text-ink mt-1">英语学科指导</div>
                                  </button>
                                  {expandedEng && engGuide && (
                                    <div className="mb-6 pb-6 border-b border-line max-w-[760px]">
                                      {renderMarkdown(engGuide.content)}
                                    </div>
                                  )}
                                </div>
                              );
                            }
                            return null;
                          })()}
                          {(() => {
                            const contentSections = engSections.filter((s) => s.slug !== "eng-readme");
                            const vocabSection = contentSections.find((section) =>
                              section.slug === "eng-vocab" ||
                              section.name.includes("AB级词汇") ||
                              (pagesBySection[section.id] || []).some((item) =>
                                item.title.includes("AB级词汇") || /ab[-_]?vocab/i.test(item.slug)
                              )
                            );
                            const insertAfter = vocabSection || contentSections[contentSections.length - 1];

                            return contentSections.map((section) => (
                              <div key={section.slug}>
                                {renderSection(section)}
                                {authed && insertAfter?.slug === section.slug && (
                                  <div className="mt-3 mb-6 rounded-xl border border-line bg-card/40 p-4">
                                    <div className="text-[14px] font-semibold tracking-[0.12em] uppercase text-muted mb-1">
                                      Listening Transcripts
                                    </div>
                                    <div className="text-[20px] font-medium text-ink mb-3">
                                      英语听力原文
                                    </div>
                                    <div className="flex flex-col">
                                      <a
                                        href="/files/eng-listening/index.html#session-2"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex items-center justify-between gap-4 py-3 border-b border-line text-lead hover:text-accent transition-colors"
                                      >
                                        <span>
                                          <span className="block text-[18px] font-medium">B2 · Session 2.1–2.4</span>
                                          <span className="block text-[14px] text-muted">24页 · Activity 1–14</span>
                                        </span>
                                        <Icon name="arrow-up-right" />
                                      </a>
                                      <a
                                        href="/files/eng-listening/index.html#session-3"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex items-center justify-between gap-4 py-3 text-lead hover:text-accent transition-colors"
                                      >
                                        <span>
                                          <span className="block text-[18px] font-medium">B2 · Session 3.1–3.4</span>
                                          <span className="block text-[14px] text-muted">32页 · Activity 1–14</span>
                                        </span>
                                        <Icon name="arrow-up-right" />
                                      </a>
                                    </div>
                                  </div>
                                )}
                              </div>
                            ));
                          })()}
                        </div>
                      </div>
                    )}
                    {otherSections.map(renderSection)}
                    {calcSections.length > 0 && (
                      <div>
                        <div className="text-[24px] font-semibold text-ink mb-2">Calculus</div>
                        <div className="text-[18px] text-muted mb-8">微积分 · 学科资料</div>
                        <div className="wiki-subject-group ml-4 pl-6 border-l-2 border-line flex flex-col gap-4">
                          {calcTop.map(renderSection)}
                          {calc1 && (
                            <div>
                              <div className="text-[20px] font-semibold text-ink mb-3">Calculus I</div>
                              <div className="text-[16px] text-muted mb-5">微积分一层次</div>
                              {renderSection(calc1)}
                            </div>
                          )}
                          {calc2 && (
                            <div>
                              <div className="text-[20px] font-semibold text-ink mb-3">Calculus II</div>
                              <div className="text-[16px] text-muted mb-5">微积分二层次</div>
                              {renderSection(calc2)}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </>
                );
              })()
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
}
