"use client";

import { useState } from "react";
import Link from "next/link";
import { search, type SearchResult, type SearchFilter } from "@/lib/search";
import Footer from "@/components/Footer";
import "@/components/utility-pages.css";
import PasswordField from "@/components/PasswordField";
import Icon from "@/components/Icon";
import FormField from "@/components/FormField";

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
  } catch {
    // Verification failures must remain locked; only the server can grant access.
  }
  return false;
}

export default function WikiAskPage() {
  const [authed, setAuthed] = useState(() => {
    if (typeof window === "undefined") return false;
    return sessionStorage.getItem("wiki-auth") === "true";
  });
  const [input, setInput] = useState("");
  const [error, setError] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [modelLoading, setModelLoading] = useState(false);
  const [filter, setFilter] = useState<SearchFilter>("all");
  const [searchError, setSearchError] = useState("");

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

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setSearchError("");
    setSearched(false);
    setModelLoading(true);

    try {
      const res = await search(query.trim(), 10, filter);
      setResults(res);
      setSearched(true);
    } catch (err) {
      console.error("Search error:", err);
      setSearchError("Search unavailable. Please try again.");
    } finally {
      setLoading(false);
      setModelLoading(false);
    }
  };

  const handleFilterChange = async (newFilter: SearchFilter) => {
    setFilter(newFilter);
    if (searched && query.trim()) {
      setLoading(true);
      setSearchError("");
      try {
        const res = await search(query.trim(), 10, newFilter);
        setResults(res);
      } catch (err) {
        console.error("Search error:", err);
        setSearchError("Search unavailable. Please try again.");
      } finally {
        setLoading(false);
      }
    }
  };

  if (!authed) {
    return (
      <div className="knowledge-page wiki-ask-page">
        <section className="knowledge-intro">
          <div className="text-[20px] font-medium tracking-[0.16em] uppercase text-muted mb-6">
            Wiki / Ask
          </div>
          <h1 className="text-[44px] font-light text-ink leading-[1.25] mb-5" style={{ textWrap: "balance" }}>
            Ask the <span className="text-accent font-semibold">knowledge base</span>.
          </h1>
          <p className="text-[18px] text-muted mt-4">
            Password required to unlock content.
          </p>
        </section>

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

        <Footer />
      </div>
    );
  }

  return (
    <div className="knowledge-page wiki-ask-page">
      <section className="knowledge-intro">
        <div className="text-[20px] font-medium tracking-[0.16em] uppercase text-muted mb-6">
          Wiki / Ask
        </div>
        <h1 className="text-[44px] font-light text-ink leading-[1.25] mb-5" style={{ textWrap: "balance" }}>
          Ask the <span className="text-accent font-semibold">knowledge base</span>.
        </h1>
        <p className="text-[20px] font-medium text-lead leading-[1.6] max-w-[520px]">
          Semantic search across blog posts and wiki notes. Powered by
          all-MiniLM-L6-v2, runs locally in your browser.
        </p>
      </section>

      <section className="knowledge-query">
        <form onSubmit={handleSearch} className="flex flex-wrap items-start gap-4">
          <div className="min-w-0 flex-1 max-w-[600px]">
          <FormField id="wiki-query" label="Search the knowledge base" error={searchError}>
          <input
            id="wiki-query"
            name="query"
            aria-invalid={Boolean(searchError)}
            aria-describedby={searchError ? "wiki-query-error" : undefined}
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setSearchError(""); }}
            placeholder="Ask anything..."
            className="flex-1 max-w-[600px] bg-card border border-line rounded-lg px-4 py-2.5 text-[18px] text-ink focus:outline-none focus:border-accent transition-colors"
            disabled={loading}
          />
          </FormField>
          </div>
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="mt-7 min-h-11 text-[18px] font-medium text-ink border-b border-ink pb-1 hover:text-accent hover:border-accent transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Search <Icon name="arrow-right" />
          </button>
        </form>
        {modelLoading && (
          <p className="text-[16px] text-muted mt-4">
            Loading model (first time ~30s)...
          </p>
        )}
      </section>

      {searched && !loading && (
        <section className="knowledge-section">
          <div className="wiki-results-heading flex items-center justify-between mb-8">
            <div className="text-[20px] font-medium tracking-[0.16em] uppercase text-muted">
              {results.length} Result{results.length !== 1 ? "s" : ""}
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-3">
                {(["all", "blog", "wiki"] as SearchFilter[]).map((f) => (
                  <button
                    key={f}
                    onClick={() => handleFilterChange(f)}
                    className={`text-[16px] pb-0.5 border-b-2 transition-colors capitalize ${
                      filter === f
                        ? "font-semibold text-ink border-accent"
                        : "font-normal text-body border-transparent hover:text-accent"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
          </div>
          {results.length === 0 ? (
            <p className="text-[20px] text-muted">No matches found.</p>
          ) : (
            <div className="flex flex-col">
              {results.map((r, idx) => (
                <div
                  key={r.id}
                  className={`py-6 ${idx < results.length - 1 ? "border-b border-line" : ""}`}
                >
                  <div className="wiki-result-title flex items-baseline justify-between gap-4 mb-1">
                    {r.type === "blog" ? (
                      <Link
                        href={`/blog/${r.id.replace(/^blog\//, "")}`}
                        className="text-[22px] font-medium text-lead hover:text-accent transition-colors"
                      >
                        {r.title}
                      </Link>
                    ) : (
                      <Link
                        href={`/wiki/${r.id.split("/").pop()}`}
                        className="text-[22px] font-medium text-lead hover:text-accent transition-colors"
                      >
                        {r.title}
                      </Link>
                    )}
                    <span className="text-[16px] text-muted shrink-0">
                      {(r.score * 100).toFixed(1)}%
                    </span>
                  </div>
                  <p className="text-[16px] text-body leading-[1.5] mb-1 max-w-[700px]">
                    {r.snippet}
                  </p>
                  <div className="wiki-result-meta flex items-center gap-3">
                    <span className="text-[14px] text-muted uppercase tracking-[0.1em]">
                      {r.type}
                    </span>
                    <span className="text-[14px] text-muted/60">{r.id}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <Footer />
    </div>
  );
}
