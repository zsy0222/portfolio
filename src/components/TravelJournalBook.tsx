"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent, type TouchEvent } from "react";
import styles from "./TravelJournalBook.module.css";

export type JournalBlock = {
  kind: "paragraph" | "heading" | "subheading" | "timeline";
  text: string;
};

export type JournalChapter = {
  number: string;
  title: string;
  english: string;
  region: string;
  blocks: JournalBlock[];
  photos: { src: string; width: number; height: number }[];
};

type Props = { chapters: JournalChapter[]; photoTotal: number };

function inlineText(value: string) {
  return value.split(/(\*\*.*?\*\*|\*.*?\*)/g).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("*") && part.endsWith("*")) return <em key={index}>{part.slice(1, -1)}</em>;
    return part;
  });
}

const pad = (value: number) => String(value).padStart(2, "0");

export default function TravelJournalBook({ chapters, photoTotal }: Props) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [pendingIndex, setPendingIndex] = useState<number | null>(null);
  const [turnDirection, setTurnDirection] = useState<"next" | "previous" | null>(null);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const lightboxRef = useRef<HTMLDialogElement>(null);
  const touchStart = useRef<number | null>(null);
  const chapter = chapters[activeIndex];
  const photos = chapter?.photos ?? [];
  const activePhoto = photos[photoIndex] ?? photos[0];
  const leadIndex = chapter?.blocks.findIndex((block) => block.kind === "paragraph") ?? -1;
  const lead = leadIndex >= 0 ? chapter.blocks[leadIndex] : null;
  const storyBlocks = chapter?.blocks.filter((_, index) => index !== leadIndex) ?? [];
  const thumbStart = Math.max(0, Math.min(photoIndex - 1, photos.length - 4));
  const visibleThumbs = photos.slice(thumbStart, thumbStart + 4);

  useEffect(() => {
    if (!lightboxOpen) return;
    const dialog = lightboxRef.current;
    if (!dialog) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (!dialog.open) dialog.showModal();
    return () => { document.body.style.overflow = previousOverflow; };
  }, [lightboxOpen]);

  const finishTurn = () => {
    if (pendingIndex !== null) {
      setActiveIndex(pendingIndex);
      setPhotoIndex(0);
    }
    setPendingIndex(null);
    setTurnDirection(null);
  };

  const goToChapter = (nextIndex: number) => {
    if (turnDirection || nextIndex === activeIndex || nextIndex < 0 || nextIndex >= chapters.length) return;
    const direction = nextIndex > activeIndex ? "next" : "previous";
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setActiveIndex(nextIndex);
      setPhotoIndex(0);
      return;
    }
    setPendingIndex(nextIndex);
    setTurnDirection(direction);
  };

  const moveChapter = (direction: -1 | 1) => {
    goToChapter((activeIndex + direction + chapters.length) % chapters.length);
  };

  const movePhoto = (direction: -1 | 1) => {
    if (photos.length < 2) return;
    setPhotoIndex((current) => (current + direction + photos.length) % photos.length);
  };

  const closeLightbox = () => lightboxRef.current?.close();
  const restoreLightbox = () => setLightboxOpen(false);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey || lightboxOpen) return;
    if (event.key === "ArrowLeft") { event.preventDefault(); moveChapter(-1); }
    if (event.key === "ArrowRight") { event.preventDefault(); moveChapter(1); }
  };

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    touchStart.current = event.changedTouches[0]?.clientX ?? null;
  };
  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    if (touchStart.current === null) return;
    const delta = (event.changedTouches[0]?.clientX ?? touchStart.current) - touchStart.current;
    touchStart.current = null;
    if (Math.abs(delta) > 55) moveChapter(delta < 0 ? 1 : -1);
  };

  if (!chapter) return null;

  return (
    <div className={styles.page + " travel-journal-page"}>
      <div className={styles.pageMeta}>
        <Link href="/blog" className={styles.backLink}><span aria-hidden="true">←</span> BLOG / JOURNAL</Link>
        <span>{pad(chapters.length)} JOURNEYS <i /> {photoTotal} PHOTOGRAPHS</span>
      </div>

      <div className={styles.mainLayout} onKeyDown={handleKeyDown}>
        <section className={styles.bookColumn} aria-label="旅行手册阅读区">
          <div className={styles.bookFrame}>
            <div className={styles.bookSpread} onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd} aria-label="旅行手册跨页">
              <article className={styles.pageLeaf + " " + styles.leftPage}>
                <div className={styles.paperTopline}>
                  <span>TRAVEL JOURNAL</span>
                  <span>VOL. {pad(activeIndex + 1)}</span>
                </div>
                <div className={styles.chapterTitle}>
                  <span className={styles.chapterNumber}>{chapter.number}</span>
                  <span className={styles.chapterTitleText}>
                    <strong>{chapter.title}</strong>
                    <em>{chapter.english}</em>
                  </span>
                </div>
                <span className={styles.redRule} />
                {lead && <p className={styles.chapterLead}>{inlineText(lead.text)}</p>}

                <div className={styles.photoStage}>
                  {activePhoto ? (
                    <button type="button" className={styles.mainPhotoButton}
                      onClick={() => setLightboxOpen(true)}
                      aria-label={"放大查看" + chapter.title + "旅行照片 " + (photoIndex + 1)}>
                      <Image key={activePhoto.src} src={activePhoto.src}
                        alt={chapter.title + "旅行照片 " + (photoIndex + 1)}
                        fill sizes="(max-width: 760px) 90vw, (max-width: 1200px) 44vw, 36vw"
                        className={styles.mainPhoto} priority={activeIndex === 0 && photoIndex === 0} />
                      <span className={styles.photoExpand}>VIEW PHOTO ↗</span>
                    </button>
                  ) : <div className={styles.photoPlaceholder}>PHOTOGRAPHS TO BE ADDED</div>}
                  <div className={styles.postmark} aria-hidden="true"><span>CHENMU</span><b>✳</b><span>FIELD NOTES</span></div>
                  <span className={styles.photoIndex}>{pad(photoIndex + 1)} / {pad(photos.length)}</span>
                </div>

                <div className={styles.photoRail}>
                  {visibleThumbs.map((photo, index) => {
                    const actualIndex = thumbStart + index;
                    return (
                      <button key={photo.src} type="button"
                        className={styles.photoThumb + (actualIndex === photoIndex ? " " + styles.photoThumbActive : "")}
                        aria-label={"选择第 " + (actualIndex + 1) + " 张照片"}
                        aria-pressed={actualIndex === photoIndex}
                        onClick={() => setPhotoIndex(actualIndex)}>
                        <Image src={photo.src} alt="" fill sizes="90px" className={styles.thumbImage} />
                      </button>
                    );
                  })}
                  <button type="button" className={styles.photoCountButton}
                    onClick={() => setLightboxOpen(true)} aria-label={"浏览" + photos.length + "张" + chapter.title + "旅行照片"}>
                    <span>+{Math.max(0, photos.length - visibleThumbs.length)}</span>
                    <small>PHOTOS</small>
                  </button>
                </div>
                <div className={styles.pageFooter}>
                  <span>PERSONAL TRAVEL ARCHIVE</span>
                  <span>{chapter.region}</span>
                </div>
              </article>

              <div className={styles.spine} aria-hidden="true"><span /><span /><span /><span /></div>

              <article className={styles.pageLeaf + " " + styles.rightPage}>
                <div className={styles.paperTopline}>
                  <span>NOTES FROM THE ROAD</span>
                  <span>{chapter.number} / {pad(chapters.length)}</span>
                </div>
                <div className={styles.notesHeading}>
                  <span className={styles.notesKicker}>FIELD NOTES · {chapter.region.toUpperCase()}</span>
                  <h2>{chapter.title}</h2>
                  <em>{chapter.english}</em>
                </div>
                <div className={styles.notesBody} aria-label={chapter.title + "旅行文案"}>
                  {storyBlocks.map((block, index) => {
                    if (block.kind === "heading") return <h3 key={index}>{block.text}</h3>;
                    if (block.kind === "subheading") return <h4 key={index}>{block.text}</h4>;
                    if (block.kind === "timeline") {
                      const match = block.text.match(/^(\d{2}:\d{2})\s*(.*)$/);
                      return <div className={styles.timelineRow} key={index}><time>{match?.[1] ?? ""}</time><span>{match?.[2] ?? block.text}</span></div>;
                    }
                    return <p key={index}>{inlineText(block.text)}</p>;
                  })}
                </div>
                <div className={styles.readingFooter}>
                  <span>END OF ENTRY</span>
                  <button type="button" onClick={() => moveChapter(1)} disabled={Boolean(turnDirection)}>
                    NEXT JOURNEY <span aria-hidden="true">↗</span>
                  </button>
                </div>
              </article>

              {turnDirection && (
                <div className={styles.turnLeaf + " " + (turnDirection === "next" ? styles.turnNext : styles.turnPrevious)}
                  aria-hidden="true" onAnimationEnd={finishTurn} />
              )}
            </div>
          </div>

          <div className={styles.bookControls}>
            <button type="button" onClick={() => moveChapter(-1)} disabled={Boolean(turnDirection)}>
              <span aria-hidden="true">←</span> PREVIOUS
            </button>
            <span className={styles.chapterCounter} aria-live="polite">{pad(activeIndex + 1)} <i /> {pad(chapters.length)}</span>
            <button type="button" onClick={() => moveChapter(1)} disabled={Boolean(turnDirection)}>
              NEXT <span aria-hidden="true">→</span>
            </button>
          </div>
        </section>

        <aside className={styles.indexPanel} aria-label="旅行手册目录">
          <div className={styles.indexIntro}>
            <span className={styles.indexEyebrow}>A BOOK OF PLACES</span>
            <h1>旅行手册</h1>
            <p className={styles.indexEnglish}>Travel Journal</p>
            <span className={styles.indexRule} />
            <p className={styles.indexDescription}>一本持续更新的旅行手册，<br />记录在路上的风景、见闻与思考。</p>
          </div>
          <nav className={styles.chapterIndex} aria-label="旅行章节">
            {chapters.map((item, index) => (
              <button key={item.number} type="button"
                className={styles.chapterLink + (index === activeIndex ? " " + styles.chapterLinkActive : "")}
                aria-current={index === activeIndex ? "page" : undefined}
                onClick={() => goToChapter(index)}>
                <span className={styles.chapterLinkNumber}>{item.number}</span>
                <span className={styles.chapterLinkTitle}>{item.title}</span>
                <span className={styles.chapterLinkArrow} aria-hidden="true">↗</span>
              </button>
            ))}
          </nav>
          <div className={styles.indexFoot}>
            <span>CHAPTER</span>
            <strong>{pad(activeIndex + 1)} <i /> {pad(chapters.length)}</strong>
          </div>
        </aside>
      </main>

      <section className={styles.moreJourneys} aria-label="更多旅程">
        <div className={styles.moreTitle}><h2>更多旅程</h2><em>More Journeys</em></div>
        <div className={styles.moreRail}>
          {chapters.map((item, index) => {
            const photo = item.photos[0];
            return (
              <button key={item.number} type="button"
                className={styles.journeyCard + (index === activeIndex ? " " + styles.journeyCardActive : "")}
                onClick={() => goToChapter(index)}>
                <span className={styles.journeyImage}>
                  {photo && <Image src={photo.src} alt="" fill sizes="180px" className={styles.journeyImageAsset} />}
                </span>
                <span className={styles.journeyLabel}>{item.title}</span>
                <em>{item.english}</em>
              </button>
            );
          })}
        </div>
        <span className={styles.moreArrow} aria-hidden="true">→</span>
      </section>

      <dialog ref={lightboxRef} className={styles.lightbox}
        aria-label={chapter.title + "旅行照片"}
        onClose={restoreLightbox}
        onCancel={(event) => { event.preventDefault(); closeLightbox(); }}
        onClick={(event) => { if (event.target === event.currentTarget) closeLightbox(); }}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") { event.preventDefault(); movePhoto(-1); }
          if (event.key === "ArrowRight") { event.preventDefault(); movePhoto(1); }
        }}>
        {activePhoto && (
          <div className={styles.lightboxContent}>
            <div className={styles.lightboxTop}>
              <span>{chapter.title} <i /> {pad(photoIndex + 1)} / {pad(photos.length)}</span>
              <button type="button" onClick={closeLightbox} aria-label="关闭照片">CLOSE ×</button>
            </div>
            <div className={styles.lightboxImage}>
              <Image key={activePhoto.src} src={activePhoto.src}
                alt={chapter.title + "旅行照片 " + (photoIndex + 1)}
                fill sizes="92vw" className={styles.lightboxAsset} />
            </div>
            <div className={styles.lightboxControls}>
              <button type="button" onClick={() => movePhoto(-1)}>← PREVIOUS</button>
              <span>TRAVEL PHOTOGRAPH / {pad(photoIndex + 1)}</span>
              <button type="button" onClick={() => movePhoto(1)}>NEXT →</button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
