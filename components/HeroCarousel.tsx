"use client";

import { useState, useEffect, useCallback } from "react";
import { ChevronLeft, ChevronRight, Play, Pause } from "lucide-react";
import HeroSlide from "./HeroSlide";

interface Series {
  id: string;
  title: string;
  coverImage: string;
  description?: string;
  type?: string;
  status?: string;
  year?: number;
}

interface HeroCarouselProps {
  series: Series[];
}

export default function HeroCarousel({ series }: HeroCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);

  // Auto-rotate every 6 seconds
  useEffect(() => {
    if (!autoPlay) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % series.length);
    }, 6000);

    return () => clearInterval(interval);
  }, [autoPlay, series.length]);

  const goToSlide = (index: number) => {
    setCurrentIndex(index);
  };

  const goToPrevious = () => {
    setCurrentIndex((prev) => (prev - 1 + series.length) % series.length);
  };

  const goToNext = () => {
    setCurrentIndex((prev) => (prev + 1) % series.length);
  };

  const toggleAutoPlay = () => {
    setAutoPlay((prev) => !prev);
  };

  // Keyboard navigation
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    // Ignore keyboard events when user is typing in an input or textarea
    const target = e.target as HTMLElement;
    if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") {
      return;
    }

    if (e.key === "ArrowLeft") {
      goToPrevious();
    } else if (e.key === "ArrowRight") {
      goToNext();
    } else if (e.key === " ") {
      e.preventDefault();
      toggleAutoPlay();
    }
  }, []);

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  if (series.length === 0) {
    return (
      <div className="relative w-full h-[500px] bg-[#1A1A1A] animate-pulse" />
    );
  }

  const top5Series = series.slice(0, 5);

  return (
    <div className="relative w-full bg-[#0A0A0A]">
      {/* Slides */}
      <div className="overflow-hidden">
        {top5Series.map((series, index) => (
          <div
            key={series.id}
            className={`transition-opacity duration-500 ${
              index === currentIndex ? "opacity-100" : "opacity-0 hidden"
            }`}
          >
            <HeroSlide
              id={series.id}
              title={series.title}
              coverImage={series.coverImage}
              description={series.description}
              type={series.type}
              status={series.status}
              year={series.year}
              rank={index + 1}
            />
          </div>
        ))}
      </div>

      {/* Navigation Arrows */}
      <button
        onClick={goToPrevious}
        className="absolute left-4 top-1/2 -translate-y-1/2 p-2 rounded-sm bg-black/50 hover:bg-black/70 text-white transition-colors z-20"
        aria-label="Previous slide"
      >
        <ChevronLeft size={24} />
      </button>
      <button
        onClick={goToNext}
        className="absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-sm bg-black/50 hover:bg-black/70 text-white transition-colors z-20"
        aria-label="Next slide"
      >
        <ChevronRight size={24} />
      </button>

      {/* Dots and Play/Pause */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-6 z-20">
        {/* Dots */}
        <div className="flex items-center gap-2">
          {top5Series.map((_, index) => (
            <button
              key={index}
              onClick={() => goToSlide(index)}
              className={`w-3 h-3 rounded-sm transition-all ${
                index === currentIndex
                  ? "bg-[#E91E63] w-8"
                  : "bg-white/50 hover:bg-white/80"
              }`}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>

        {/* Play/Pause Button */}
        <button
          onClick={toggleAutoPlay}
          className="p-2 rounded-sm bg-black/50 hover:bg-black/70 text-white transition-colors focus:outline-none focus:ring-2 focus:ring-white"
          aria-label={autoPlay ? "Pause slideshow" : "Play slideshow"}
        >
          {autoPlay ? <Pause size={20} /> : <Play size={20} />}
        </button>
      </div>
    </div>
  );
}
