import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { AlbumPhoto } from '../types/wedding';

interface AlbumCarouselSectionProps {
  title: string;
  photos: AlbumPhoto[];
}

export const AlbumCarouselSection: React.FC<AlbumCarouselSectionProps> = ({ title, photos }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [paused, setPaused] = useState(false);

  const total = photos.length;

  useEffect(() => {
    if (paused || lightboxOpen || total <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % total);
    }, 3800);
    return () => clearInterval(timer);
  }, [paused, lightboxOpen, total]);

  if (total === 0) return null;

  const prev = () => setActiveIndex((i) => (i - 1 + total) % total);
  const next = () => setActiveIndex((i) => (i + 1) % total);

  const getOffset = (idx: number) => {
    let diff = idx - activeIndex;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;
    return diff;
  };

  return (
    <section className="relative z-10 px-4 md:px-6 py-10 md:py-14 overflow-hidden">
      <img
        src="/assets/theme/leaf-background.webp"
        alt=""
        className="pointer-events-none absolute right-[-18%] top-[-6%] w-[46%] rotate-[38deg] opacity-[0.1] select-none"
      />

      <h2 className="text-center font-['Times_New_Roman',serif] text-[20px] font-bold uppercase tracking-[0.03em] text-[#7c6a60] mb-8">
        {title}
      </h2>

      {/* 3D Coverflow Stage */}
      <div
        className="relative mx-auto w-full max-w-[380px] md:max-w-[600px] h-[340px] md:h-[520px] flex items-center justify-center"
        style={{ perspective: '1000px' }}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        {photos.map((photo, idx) => {
          const offset = getOffset(idx);
          const abs = Math.abs(offset);
          const isActive = offset === 0;

          if (abs > 3) return null;

          const translateX = offset * 58;
          const translateZ = -abs * 145;
          const rotateY = offset * -38;
          const scale = isActive ? 1 : Math.max(0.7, 1 - abs * 0.14);
          const opacity = isActive ? 1 : Math.max(0.25, 1 - abs * 0.28);
          const zIndex = 100 - abs * 10;

          return (
            <button
              key={photo.id}
              type="button"
              onClick={() => {
                if (isActive) {
                  setLightboxOpen(true);
                } else {
                  setActiveIndex(idx);
                }
              }}
              aria-label={photo.caption || `Ảnh cưới ${idx + 1}`}
              className={`absolute w-[210px] md:w-[320px] overflow-hidden rounded-2xl shadow-xl transition-all ease-in-out ${
                isActive ? 'ring-2 ring-white/40 cursor-zoom-in' : 'cursor-pointer'
              }`}
              style={{
                aspectRatio: String(photo.aspectRatio || 0.707031),
                maxHeight: '100%',
                transitionDuration: '1100ms',
                transform: `translateX(${translateX}%) translateZ(${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                opacity,
                zIndex,
              }}
            >
              <img
                src={photo.url}
                alt={photo.caption}
                decoding="async"
                className="h-full w-full object-cover"
              />
            </button>
          );
        })}

        {/* Desktop navigation arrows */}
        {total > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Previous photo"
              className="hidden md:flex absolute left-2 z-[120] h-10 w-10 items-center justify-center rounded-full bg-white/80 text-[#7c6a60] shadow-md backdrop-blur-sm transition hover:bg-white"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next photo"
              className="hidden md:flex absolute right-2 z-[120] h-10 w-10 items-center justify-center rounded-full bg-white/80 text-[#7c6a60] shadow-md backdrop-blur-sm transition hover:bg-white"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {/* Mobile arrows + counter */}
      <div className="mt-5 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={prev}
          aria-label="Ảnh trước"
          className="md:hidden flex h-8 w-8 items-center justify-center rounded-full border border-[#7c6a60]/30 text-[#7c6a60]"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="font-baskerville text-sm tracking-widest text-[#918077]">
          {activeIndex + 1} / {total}
        </span>
        <button
          type="button"
          onClick={next}
          aria-label="Ảnh tiếp"
          className="md:hidden flex h-8 w-8 items-center justify-center rounded-full border border-[#7c6a60]/30 text-[#7c6a60]"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Lightbox Modal */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => setLightboxOpen(false)}
        >
          <div className="absolute top-4 left-5 text-sm font-medium text-white/80">
            {activeIndex + 1} / {total}
          </div>
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Đóng"
            className="absolute top-4 right-5 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>

          <div
            className="relative flex max-h-[75vh] max-w-4xl items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={prev}
              className="mr-2 sm:mr-5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <img
              src={photos[activeIndex].url}
              alt={photos[activeIndex].caption}
              className="max-h-[72vh] max-w-[75vw] rounded-xl object-contain shadow-2xl"
            />
            <button
              type="button"
              onClick={next}
              className="ml-2 sm:ml-5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </div>

          {/* Thumbnails */}
          <div
            className="mt-5 flex max-w-full gap-2 overflow-x-auto rounded-xl bg-black/30 p-2 backdrop-blur-sm"
            onClick={(e) => e.stopPropagation()}
          >
            {photos.map((photo, idx) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`h-14 w-12 shrink-0 overflow-hidden rounded-lg transition ${
                  idx === activeIndex ? 'ring-2 ring-[#7c6a60] scale-105' : 'opacity-55 hover:opacity-90'
                }`}
              >
                <img
                  src={photo.url}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
