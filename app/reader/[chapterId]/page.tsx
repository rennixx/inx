"use client";

import { useEffect, useRef, useState, use, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Home } from "lucide-react";
import { usePullToNavigate } from "@/hooks/usePullToNavigate";
import PullIndicator from "@/components/PullIndicator";

interface Page {
  id: string;
  imageUrl: string;
  pageOrder: number;
}

interface ChapterInfo {
  id: string;
  chapterNumber: number;
}

interface ReaderPageProps {
  params: Promise<{
    chapterId: string;
  }>;
}

export default function ReaderPage({ params }: ReaderPageProps) {
  const { chapterId } = use(params);
  const searchParams = useSearchParams();
  const router = useRouter();
  const [pages, setPages] = useState<Page[]>([]);
  const [allChapters, setAllChapters] = useState<ChapterInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [showMobileOverlay, setShowMobileOverlay] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const tapTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Track current page based on scroll position
  const [currentPage, setCurrentPage] = useState(1);

  // Fetch chapter pages and all chapters for navigation
  useEffect(() => {
    async function fetchPages() {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/chapters/${chapterId}/pages`);
        const data = await response.json();
        setPages(data.pages || []);

        // Get series ID from URL params or fallback to localStorage
        let seriesId: string | null = searchParams.get("series");
        if (!seriesId) {
          const history = JSON.parse(localStorage.getItem("history") || "{}");
          seriesId = Object.keys(history).find(key => history[key] === chapterId) || null;
        }

        if (seriesId) {
          // Store in history for future navigation
          const history = JSON.parse(localStorage.getItem("history") || "{}");
          history[seriesId] = chapterId;
          localStorage.setItem("history", JSON.stringify(history));

          // Track read event for popularity ranking
          fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/track-read`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ seriesId, chapterId }),
          }).catch(err => console.error("Failed to track read:", err));

          // Fetch all chapters for navigation
          const chaptersRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/manga/${seriesId}/chapters?limit=10000`);
          if (chaptersRes.ok) {
            const chaptersData = await chaptersRes.json();
            setAllChapters(chaptersData.chapters || []);
          }
        }
      } catch (error) {
        console.error("Failed to fetch pages:", error);
        // Mock data for development
        setPages(
          Array.from({ length: 20 }, (_, i) => ({
            id: `page-${i}`,
            imageUrl: `https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&h=1200&fit=crop`,
            pageOrder: i + 1,
          }))
        );
      } finally {
        setLoading(false);
      }
    }

    fetchPages();
  }, [chapterId, searchParams]);

  // Progress tracker & current page
  useEffect(() => {
    const handleScroll = () => {
      if (!contentRef.current) return;

      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const scrollPercent = (scrollTop / docHeight) * 100;
      setProgress(Math.min(scrollPercent, 100));

      // Calculate current page based on scroll position
      const pageElements = contentRef.current.querySelectorAll('[data-page-order]');
      let currentPageNum = 1;
      for (const pageEl of Array.from(pageElements)) {
        const rect = pageEl.getBoundingClientRect();
        if (rect.top <= window.innerHeight / 2) {
          currentPageNum = parseInt(pageEl.getAttribute('data-page-order') || '1');
        }
      }
      setCurrentPage(currentPageNum);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [pages]);

  // Find current and adjacent chapters
  // Chapters are in descending order (highest first), so:
  // - "Previous" (higher chapter) = lower index
  // - "Next" (lower chapter) = higher index
  const currentIndex = allChapters.findIndex(ch => ch.id === chapterId);
  const prevChapter = currentIndex < allChapters.length - 1 ? allChapters[currentIndex + 1] : null; // Higher chapter number
  const nextChapter = currentIndex > 0 ? allChapters[currentIndex - 1] : null; // Lower chapter number

  // Navigation handlers - preserve series ID in URL
  const seriesId = searchParams.get("series");

  const goToChapter = (chapterId: string) => {
    if (chapterId) {
      window.scrollTo({ top: 0, behavior: "instant" });
      const url = seriesId ? `/reader/${chapterId}?series=${seriesId}` : `/reader/${chapterId}`;
      router.push(url);
    }
  };

  const goToPrev = () => {
    if (prevChapter) {
      goToChapter(prevChapter.id);
    }
  };

  const goToNext = () => {
    if (nextChapter) {
      goToChapter(nextChapter.id);
    }
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only handle arrow keys if not typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      switch (e.key) {
        case "ArrowUp":
        case "ArrowLeft":
          e.preventDefault();
          goToPrev();
          break;
        case "ArrowDown":
        case "ArrowRight":
          e.preventDefault();
          goToNext();
          break;
        case "Home":
          e.preventDefault();
          router.push("/");
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [prevChapter, nextChapter]);

  // Pull-to-navigate for mobile
  const { onTouchStart, onTouchMove, onTouchEnd, pullOffset, pullProgress, pullDirection } = usePullToNavigate({
    goToNext,
    goToPrev,
    hasNext: !!nextChapter,
    hasPrev: !!prevChapter,
    threshold: 150,
  });

  // Tap to show/hide mobile overlay
  const handleContentTap = useCallback((e: React.MouseEvent) => {
    // Ignore taps on buttons and interactive elements
    if ((e.target as HTMLElement).closest('button, a, .no-overlay-toggle')) {
      return;
    }

    // Clear any pending timeout
    if (tapTimeoutRef.current) {
      clearTimeout(tapTimeoutRef.current);
    }

    // Distinguish between tap and drag (pull gesture)
    const wasPulling = pullOffset !== 0;
    if (wasPulling) {
      return; // Don't toggle overlay after a pull gesture
    }

    // Toggle overlay on tap
    tapTimeoutRef.current = setTimeout(() => {
      setShowMobileOverlay(prev => !prev);
    }, 200);
  }, [pullOffset]);

  const goBack = () => {
    router.back();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-foreground">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen -mt-16">
      {/* Progress Bar */}
      <div className="fixed top-0 left-0 right-0 h-[2px] bg-[#1A1A1A] z-50">
        <div
          className="h-full bg-[#E91E63] transition-all duration-150 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Reader Content */}
      <div
        ref={contentRef}
        className="flex flex-col items-center bg-background relative z-10"
        style={{
          scrollBehavior: "smooth",
          transform: `translateY(${pullOffset}px)`,
          transition: pullOffset === 0 ? 'transform 0.3s ease-out' : 'none',
        }}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onClick={handleContentTap}
      >
        {/* Previous Chapter (above - part of content flow) */}
        {prevChapter && pullDirection === 'down' && (
          <div
            className="w-full flex items-center justify-center"
            style={{
              opacity: pullProgress * 0.3,
            }}
          >
            <div className="text-center py-20">
              <div className="text-6xl font-bold text-foreground">Ch. {prevChapter.chapterNumber}</div>
              <div className="text-muted mt-2">Previous Chapter</div>
            </div>
          </div>
        )}

        {/* Current Chapter Pages */}
        {pages.map((page) => {
          const proxyUrl = `${process.env.NEXT_PUBLIC_API_URL}/api/proxy?url=${encodeURIComponent(page.imageUrl)}`;

          return (
            <div key={page.id} className="w-full" data-page-order={page.pageOrder}>
              <Image
                src={proxyUrl}
                alt={`Page ${page.pageOrder}`}
                width={0}
                height={0}
                sizes="100vw"
                className="w-full h-auto"
                loading="lazy"
                unoptimized
              />
            </div>
          );
        })}

        {/* Next Chapter (below - part of content flow) */}
        {nextChapter && pullDirection === 'up' && (
          <div
            className="w-full flex items-center justify-center"
            style={{
              opacity: pullProgress * 0.3,
            }}
          >
            <div className="text-center py-20">
              <div className="text-6xl font-bold text-foreground">Ch. {nextChapter.chapterNumber}</div>
              <div className="text-muted mt-2">Next Chapter</div>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Overlay - Top & Bottom Bars */}
      {showMobileOverlay && (
        <>
          {/* Top Bar - Chapter Info - Floating */}
          <div className="fixed top-4 left-4 right-4 bg-black/80 backdrop-blur-md rounded-full z-50 md:hidden" onClick={(e) => e.stopPropagation()}>
            <div className="px-4 py-2">
              <div className="flex items-center justify-between">
                <button
                  onClick={() => router.back()}
                  className="text-foreground hover:text-[#E91E63] transition-colors p-1"
                >
                  <ChevronLeft size={24} />
                </button>
                <div className="text-center flex-1 mx-3">
                  <div className="text-sm font-medium text-foreground">
                    Chapter {currentIndex >= 0 ? allChapters[currentIndex]?.chapterNumber : "-"}
                  </div>
                </div>
                <button
                  onClick={() => router.push("/")}
                  className="text-foreground hover:text-[#E91E63] transition-colors p-1"
                >
                  <Home size={20} />
                </button>
              </div>
            </div>
          </div>

          {/* Bottom Bar - Page Count - Floating */}
          <div className="fixed bottom-4 right-4 bg-black/80 backdrop-blur-md rounded-full z-50 md:hidden">
            <div className="px-4 py-2">
              <div className="flex items-center gap-3">
                <div className="text-sm font-medium text-foreground">
                  {currentPage} / {pages.length}
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Navigation Bar - hidden on mobile */}
      <div className="fixed bottom-0 left-0 right-0 bg-black/90 backdrop-blur-sm border-t border-[#1A1A1A] z-40 hidden md:block">
        <div className="max-w-4xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between gap-4">
            {/* Prev Chapter */}
            <button
              onClick={goToPrev}
              disabled={!prevChapter}
              className="flex items-center gap-2 px-4 py-2 bg-[#1A1A1A] text-foreground disabled:opacity-30 disabled:cursor-not-allowed text-sm font-medium rounded-sm transition-colors hover:bg-[#252525]"
              title="Previous chapter (↑/←)"
            >
              <ChevronLeft size={18} />
              <span className="hidden sm:inline">
                {prevChapter ? `Ch. ${prevChapter.chapterNumber}` : "Previous"}
              </span>
            </button>

            {/* Chapter Info & Center Actions */}
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.push("/")}
                className="p-2 text-muted hover:text-foreground transition-colors"
                title="Home"
              >
                <Home size={20} />
              </button>

              <div className="text-center">
                <div className="text-sm font-medium text-foreground">
                  Chapter {currentIndex >= 0 ? allChapters[currentIndex]?.chapterNumber : "-"}
                </div>
                <div className="text-xs text-muted">
                  {currentIndex >= 0 && currentIndex < allChapters.length - 1
                    ? `${currentIndex + 1} / ${allChapters.length}`
                    : `${allChapters.length} chapters`}
                </div>
              </div>

              <button
                onClick={goBack}
                className="p-2 text-muted hover:text-foreground transition-colors"
                title="Back to series"
              >
                <ChevronLeft size={20} className="rotate-90" />
              </button>
            </div>

            {/* Next Chapter */}
            <button
              onClick={goToNext}
              disabled={!nextChapter}
              className="flex items-center gap-2 px-4 py-2 bg-[#E91E63] text-white disabled:opacity-30 disabled:cursor-not-allowed text-sm font-medium rounded-sm transition-colors hover:bg-[#D81B60]"
              title="Next chapter (↓/→)"
            >
              <span className="hidden sm:inline">
                {nextChapter ? `Ch. ${nextChapter.chapterNumber}` : "Next"}
              </span>
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Keyboard hint - hidden on mobile */}
      <div className="fixed bottom-24 right-4 bg-black/70 backdrop-blur-sm px-3 py-2 rounded-sm text-xs text-muted opacity-0 hover:opacity-100 transition-opacity hidden md:block">
        Use ↑↓ or ←→ to navigate chapters
      </div>

      {/* Pull-to-navigate indicator */}
      {pullDirection && (
        <PullIndicator
          direction={pullDirection}
          progress={pullProgress}
          chapterNumber={pullDirection === 'up' ? nextChapter?.chapterNumber : prevChapter?.chapterNumber}
        />
      )}
    </div>
  );
}
