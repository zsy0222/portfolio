"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { travelPhotoAlbums } from "@/data/travel-photos";
import styles from "./TravelPhotos.module.css";

const rotations = ["-1.2deg", "1.1deg", "-.7deg", ".8deg", "-1deg", ".5deg"];
const pad = (value: number) => String(value).padStart(2, "0");

export default function TravelPhotos() {
  const [albumIndex, setAlbumIndex] = useState<number | null>(null);
  const [photoIndex, setPhotoIndex] = useState(0);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openedFromRef = useRef<HTMLButtonElement | null>(null);
  const filmstripRef = useRef<HTMLDivElement>(null);
  const thumbsRef = useRef<Array<HTMLButtonElement | null>>([]);
  const album = albumIndex === null ? null : travelPhotoAlbums[albumIndex];
  const isOpen = album !== null;
  const photo = album ? album.photos[photoIndex] : null;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("collection") !== "photos") return;
    const place = params.get("place");
    if (!place) return;
    const index = travelPhotoAlbums.findIndex((item) => item.id === place);
    if (index < 0) return;
    const frame = requestAnimationFrame(() => setAlbumIndex(index));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (!dialog.open) dialog.showModal();
    return () => { document.body.style.overflow = previousOverflow; };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const rail = filmstripRef.current;
    const active = thumbsRef.current[photoIndex];
    if (!rail || !active) return;
    rail.scrollTo({ left: active.offsetLeft - rail.clientWidth / 2 + active.clientWidth / 2, behavior: "smooth" });
  }, [photoIndex, isOpen]);

  const openAlbum = (index: number, opener: HTMLButtonElement) => {
    openedFromRef.current = opener;
    setPhotoIndex(0);
    setAlbumIndex(index);
  };
  const closeAlbum = () => dialogRef.current?.close();
  const restoreFocus = () => {
    const opener = openedFromRef.current;
    setAlbumIndex(null);
    setPhotoIndex(0);
    opener?.focus({ preventScroll: true });
  };
  const movePhoto = (direction: number) => {
    if (!album) return;
    setPhotoIndex((current) => (current + direction + album.photos.length) % album.photos.length);
  };

  return (
    <>
      <section className={styles.wall} aria-label="旅行相册墙">
        {travelPhotoAlbums.map((item, index) => (
          <button key={item.id} type="button" className={styles.card}
            style={{ "--card-rotation": rotations[index % rotations.length], "--arrival": `${Math.min(index, 5) * 45}ms` } as CSSProperties}
            aria-label={`打开${item.place}旅行相册，共 ${item.photos.length} 张照片`} aria-haspopup="dialog"
            onClick={(event) => openAlbum(index, event.currentTarget)}>
            <span className={styles.paperFrame}>
              <span className={styles.paperTape} aria-hidden="true" />
              <span className={styles.imageFrame}>
                <Image src={item.photos[0].src} alt={`${item.place}旅行相册封面`} fill
                  sizes="(max-width: 600px) 88vw, (max-width: 1000px) 42vw, 27vw"
                  className={styles.cover} loading={index < 3 ? "eager" : "lazy"} />
                <span className={styles.openCue} aria-hidden="true">OPEN ALBUM <span>↗</span></span>
              </span>
              <span className={styles.paperFooter} aria-hidden="true"><span>CHENMU / TRAVEL PHOTOGRAPHS</span><span>{pad(index + 1)}</span></span>
            </span>
            <span className={styles.caption}>
              <span className={styles.cardIndex}>{pad(index + 1)}</span>
              <span className={styles.cardPlace}>
                <span className={styles.cardRegion}>{item.region}</span>
                <span className={styles.cardCity}>{item.place}<span>{item.city}</span></span>
              </span>
              <span className={styles.cardMeta}><span>{item.photos.length} PHOTOS</span><span className={styles.cardArrow} aria-hidden="true">↗</span></span>
            </span>
          </button>
        ))}
      </section>

      <dialog ref={dialogRef} className={styles.dialog} aria-labelledby="travel-photo-title" aria-describedby="travel-photo-description"
        onClose={restoreFocus}
        onCancel={(event) => { event.preventDefault(); closeAlbum(); }}
        onClick={(event) => { if (event.target === event.currentTarget) closeAlbum(); }}
        onKeyDown={(event) => {
          if (event.altKey || event.ctrlKey || event.metaKey) return;
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            movePhoto(event.key === "ArrowLeft" ? -1 : 1);
          }
        }}>
        {album && photo && (
          <div className={styles.album}>
            <div className={styles.toolbar}>
              <span>PHOTO ALBUM <span aria-hidden="true">/</span> {pad((albumIndex ?? 0) + 1)}</span>
              <button type="button" onClick={closeAlbum} className={styles.closeButton} aria-label="关闭旅行相册" autoFocus>关闭 <span aria-hidden="true">×</span></button>
            </div>
            <div className={styles.stage}>
              <Image key={photo.src} src={photo.src} alt={`${album.place}旅行照片 ${photoIndex + 1}`} fill
                sizes="(max-width: 850px) 94vw, 62vw" className={styles.stageImage} loading="eager" />
              <span className={styles.counter}>{pad(photoIndex + 1)} / {pad(album.photos.length)}</span>
            </div>
            <div className={styles.info}>
              <p className={styles.eyebrow}><span aria-hidden="true" />{album.region}</p>
              <h2 id="travel-photo-title">{album.place}<span>{album.city}</span></h2>
              <p id="travel-photo-description" className={styles.description}>{album.photos.length} 张照片 · 沿途拍下的光与风景。</p>
              <div className={styles.storyBlock}>
                <span className={styles.storyRule} aria-hidden="true" />
                <p>把沿途的光，<br /><em>留在一张张照片里。</em></p>
                {album.id === "hulunbuir" && (
                  <Link href="/blog/experience-recording-and-replay" onClick={closeAlbum} className={styles.storyLink}>
                    读呼伦贝尔的旅行随想 <span aria-hidden="true">↗</span>
                  </Link>
                )}
              </div>
              <div className={styles.navigation}>
                <button type="button" onClick={() => movePhoto(-1)} aria-label="上一张照片">← <span>上一张</span></button>
                <span aria-live="polite" aria-atomic="true">{pad(photoIndex + 1)} / {pad(album.photos.length)}<span className={styles.srOnly}> · {album.place}</span></span>
                <button type="button" onClick={() => movePhoto(1)} aria-label="下一张照片"><span>下一张</span> →</button>
              </div>
              <p className={styles.keyboardHint}>← → 切换照片 <span>ESC 关闭</span></p>
            </div>
            <div className={styles.filmstrip} ref={filmstripRef} role="group" aria-label={`${album.place}照片缩略图`}>
              {album.photos.map((item, index) => (
                <button key={item.src} type="button" ref={(node) => { thumbsRef.current[index] = node; }}
                  className={styles.thumb} aria-label={`第 ${index + 1} 张照片`}
                  aria-current={index === photoIndex ? "true" : undefined}
                  onClick={() => setPhotoIndex(index)}>
                  <Image src={item.src} alt="" fill sizes="76px" className={styles.thumbImage} loading="lazy" />
                </button>
              ))}
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
