import { readFileSync } from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import Footer from "@/components/Footer";
import TravelJournalBook, { type JournalBlock, type JournalChapter } from "@/components/TravelJournalBook";
import { travelPhotoAlbums, travelPhotoTotal } from "@/data/travel-photos";

export const metadata: Metadata = {
  title: "旅行手册 · Travel Journal — Chenmu",
  description: "一本持续更新的旅行手册，记录在路上的风景、见闻与思考。",
  alternates: { canonical: "/blog/travel" },
};

const photoAlbumByChapter: Record<string, string> = {
  "温州": "wenzhou",
  "马来西亚": "malaysia",
  "无锡": "wuxi",
  "哈尔滨": "harbin",
  "青甘环线": "qinghai-gansu",
  "重庆": "chongqing",
  "马鞍山": "maanshan",
  "台湾": "taiwan",
  "西安": "xian",
};

function parseJournal(markdown: string): JournalChapter[] {
  const entries = markdown.trim().split(/(?=^#\s+\d{2}[｜|])/m);
  return entries.map((entry) => {
    const lines = entry.split(/\r?\n/);
    const heading = lines[0]?.match(/^#\s+(\d{2})[｜|]\s*(.+)$/);
    const number = heading?.[1] ?? "00";
    const title = heading?.[2]?.trim() ?? "未命名旅程";
    let english = "";
    let start = 1;
    if (lines[1]?.trim().startsWith("*") && lines[1]?.trim().endsWith("*")) {
      english = lines[1].trim().slice(1, -1);
      start = 2;
    }
    const blocks: JournalBlock[] = [];
    for (const rawLine of lines.slice(start)) {
      const line = rawLine.trim();
      if (!line || line === "---") continue;
      if (line.startsWith("### ")) {
        blocks.push({ kind: "heading", text: line.slice(4).trim() });
      } else if (/^\*\*.+\*\*$/.test(line)) {
        blocks.push({ kind: "subheading", text: line.slice(2, -2).trim() });
      } else if (/^Day\s*\d+$/i.test(line)) {
        blocks.push({ kind: "heading", text: line });
      } else if (/^\d{2}:\d{2}\s*/.test(line)) {
        blocks.push({ kind: "timeline", text: line });
      } else {
        blocks.push({ kind: "paragraph", text: line });
      }
    }
    const albumId = photoAlbumByChapter[title.split(/[·•]/)[0].trim()] ?? photoAlbumByChapter[title];
    const album = travelPhotoAlbums.find((item) => item.id === albumId);
    return {
      number, title, english,
      region: album?.region ?? "TRAVEL ARCHIVE",
      blocks,
      photos: album?.photos ?? [],
    };
  });
}

export default function TravelPage() {
  const markdown = readFileSync(path.join(process.cwd(), "docs", "travel-journal.md"), "utf8");
  const chapters = parseJournal(markdown);
  return <><TravelJournalBook chapters={chapters} photoTotal={travelPhotoTotal} /><Footer /></>;
}
