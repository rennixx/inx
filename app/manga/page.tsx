"use client";

import { useEffect, useState } from "react";
import SeriesCard from "@/components/SeriesCard";
import MasonryGrid from "@/components/MasonryGrid";
import { ChevronLeft, ChevronRight, BookOpen } from "lucide-react";

interface Series {
  id: string;
  title: string;
  coverImage: string;
  type: string;
  status: string;
}

const SERIES_PER_PAGE = 30;

export default function MangaPage() {
  const [allSeries, setAllSeries] = useState<Series[]>([]);
  const [loading, setLoading] = useState(true);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);

  // Calculate pagination
  const totalPages = Math.ceil(allSeries.length / SERIES_PER_PAGE);
  const startIndex = (currentPage - 1) * SERIES_PER_PAGE;
  const endIndex = startIndex + SERIES_PER_PAGE;
  const currentSeries = allSeries.slice(startIndex, endIndex);

  const goToPage = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Generate page numbers to show
  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisible = 7;

    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 3) {
        for (let i = 1; i <= 5; i++) pages.push(i);
        pages.push("...");
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1);
        pages.push("...");
        for (let i = totalPages - 4; i <= totalPages; i++) pages.push(i);
      } else {
        pages.push(1);
        pages.push("...");
        pages.push(currentPage - 1);
        pages.push(currentPage);
        pages.push(currentPage + 1);
        pages.push("...");
        pages.push(totalPages);
      }
    }

    return pages;
  };

  useEffect(() => {
    async function fetchManga() {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/trending?type=manga`);
        const data = await response.json();
        setAllSeries(data.data || []);
      } catch (error) {
        console.error("Failed to fetch manga:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchManga();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen pt-20 px-4">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl font-bold text-foreground mb-2">Manga</h1>
          <p className="text-muted mb-6">Japanese comics</p>
          <MasonryGrid>
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <div className="aspect-[3/4] bg-[#1A1A1A] rounded-sm animate-pulse" />
                <div className="h-4 bg-[#1A1A1A] rounded animate-pulse w-3/4" />
                <div className="h-3 bg-[#1A1A1A] rounded animate-pulse w-1/2" />
              </div>
            ))}
          </MasonryGrid>
        </div>
      </div>
    );
  }

  const startSeries = startIndex + 1;
  const endSeries = Math.min(endIndex, allSeries.length);

  return (
    <div className="min-h-screen pt-20">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 px-4 mb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <BookOpen size={20} className="text-[#E91E63]" />
              <h1 className="text-2xl font-bold text-foreground">Manga</h1>
            </div>
            <p className="text-sm text-muted">Japanese comics</p>
          </div>
          <div className="text-sm text-muted">
            Showing {allSeries.length > 0 ? startSeries : 0}-{endSeries} of {allSeries.length} series
          </div>
        </div>

        {/* Series Grid */}
        <MasonryGrid>
          {currentSeries.map((item) => (
            <SeriesCard
              key={item.id}
              id={item.id}
              title={item.title}
              coverUrl={item.coverImage}
              type={item.type}
              status={item.status}
            />
          ))}
        </MasonryGrid>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex flex-col items-center gap-4 py-8 px-4">
            {/* Page Numbers */}
            <div className="flex items-center gap-2 flex-wrap justify-center">
              {/* Previous Button */}
              <button
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage === 1}
                className="p-2 rounded-sm bg-[#1A1A1A] hover:bg-[#252525] disabled:opacity-50 disabled:cursor-not-allowed text-foreground transition-colors"
                aria-label="Previous page"
              >
                <ChevronLeft size={16} />
              </button>

              {/* Page Numbers */}
              {getPageNumbers().map((page, index) => (
                typeof page === "number" ? (
                  <button
                    key={index}
                    onClick={() => goToPage(page)}
                    className={`min-w-[40px] h-10 px-3 rounded-sm text-sm font-medium transition-colors ${
                      currentPage === page
                        ? "bg-[#E91E63] text-white"
                        : "bg-[#1A1A1A] hover:bg-[#252525] text-foreground"
                    }`}
                  >
                    {page}
                  </button>
                ) : (
                  <span key={index} className="text-muted px-2">
                    {page}
                  </span>
                )
              ))}

              {/* Next Button */}
              <button
                onClick={() => goToPage(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="p-2 rounded-sm bg-[#1A1A1A] hover:bg-[#252525] disabled:opacity-50 disabled:cursor-not-allowed text-foreground transition-colors"
                aria-label="Next page"
              >
                <ChevronRight size={16} />
              </button>
            </div>

            {/* Page Info */}
            <div className="text-sm text-muted">
              Page {currentPage} of {totalPages}
            </div>

            {/* Quick Jump */}
            <div className="flex items-center gap-2 text-sm">
              <span className="text-muted">Go to:</span>
              <input
                type="number"
                min={1}
                max={totalPages}
                className="w-20 px-3 py-2 bg-[#1A1A1A] text-foreground rounded-sm border border-[#252525] focus:outline-none focus:border-[#E91E63] text-center"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    const page = parseInt(e.currentTarget.value);
                    if (page >= 1 && page <= totalPages) {
                      goToPage(page);
                      e.currentTarget.value = "";
                    }
                  }
                }}
                placeholder="Page"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
