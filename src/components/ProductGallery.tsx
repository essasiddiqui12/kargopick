"use client";

import { useState, useRef } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Play } from "lucide-react";

interface ProductGalleryProps {
  images: string[];
  videos?: string[];
  name: string;
  badge?: string;
  showBadge?: boolean;
  activeImageOverride?: string;
}

type MediaItem =
  | { type: "image"; url: string }
  | { type: "video"; url: string };

export default function ProductGallery({
  images,
  videos = [],
  name,
  badge,
  showBadge = true,
  activeImageOverride,
}: ProductGalleryProps) {
  const mediaItems: MediaItem[] = [
    ...images.map((url) => ({ type: "image" as const, url })),
    ...videos.map((url) => ({ type: "video" as const, url })),
  ];

  const gallery = mediaItems.length > 0 ? mediaItems : [];
  const [current, setCurrent] = useState<{ override?: string; index: number } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const overrideIndex = gallery.findIndex((item) => item.url === activeImageOverride);
  const activeIndex = current && current.override === activeImageOverride ? current.index : activeImageOverride ? overrideIndex : 0;
  const activeItem = activeIndex >= 0
    ? gallery[activeIndex]
    : activeImageOverride
      ? { type: "image" as const, url: activeImageOverride }
      : gallery[0];

  function selectImage(index: number) {
    setCurrent({ override: activeImageOverride, index });
  }

  if (!activeItem) {
    return (
      <div className="relative aspect-[3/4] sm:aspect-square overflow-hidden rounded-2xl border border-surface-200 bg-surface-100" />
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative aspect-[3/4] sm:aspect-square overflow-hidden rounded-xl bg-surface-50">
        {activeItem.type === "image" ? (
          <Image
            src={activeItem.url}
            alt={name}
            fill
            className="object-contain"
            priority
          />
        ) : (
          <video
            ref={videoRef}
            src={activeItem.url}
            className="h-full w-full object-contain"
            controls
            playsInline
          />
        )}
        {showBadge && badge && (
          <span className="absolute left-3 top-3 rounded-full bg-brand-500 px-3 py-1 text-xs font-semibold text-white">
            {badge}
          </span>
        )}

        {gallery.length > 1 && (
          <>
            {activeIndex > 0 && (
              <button
                type="button"
                onClick={() => selectImage(activeIndex - 1)}
                className="absolute left-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-surface-700 shadow-md hover:bg-white"
                aria-label="Previous product photo or video"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}
            {activeIndex < gallery.length - 1 && (
              <button
                type="button"
                onClick={() => selectImage(activeIndex < 0 ? 0 : activeIndex + 1)}
                className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-surface-700 shadow-md hover:bg-white"
                aria-label="Next product photo or video"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </>
        )}
      </div>

      {gallery.length > 1 && (
        <div
          ref={scrollRef}
          className="flex gap-2 overflow-x-auto snap-x snap-mandatory scroll-smooth scrollbar-hide"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {gallery.map((item, index) => (
            <button
              key={`${item.url}-${index}`}
              type="button"
              onClick={() => selectImage(index)}
              aria-label={`View product ${item.type} ${index + 1}`}
              aria-pressed={index === activeIndex}
              className={`relative h-14 w-14 flex-shrink-0 snap-start overflow-hidden rounded-xl border-2 transition-all ${
                index === activeIndex
                  ? "border-brand-500 ring-2 ring-brand-200"
                  : "border-surface-200 hover:border-brand-300"
              }`}
            >
              {item.type === "image" ? (
                <Image
                  src={item.url}
                  alt=""
                  fill
                  className="object-cover"
                  sizes="56px"
                />
              ) : (
                <div className="relative h-full w-full bg-surface-200">
                  <video
                    src={item.url}
                    className="h-full w-full object-cover"
                    muted
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                    <Play className="h-5 w-5 text-white" />
                  </div>
                </div>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
