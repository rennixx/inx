"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Tag, Search, ChevronLeft, ChevronRight } from "lucide-react";
import SeriesCard from "@/components/SeriesCard";

interface Series {
  id: string;
  title: string;
  coverImage: string;
  type?: string;
  status?: string;
  genres?: string[];
}

const ITEMS_PER_PAGE = 24;

// Common genre list (these come from MangaDex)
const COMMON_GENRES = [
  "Action", "Adventure", "Comedy", "Crime", "Drama", "Fantasy", "Isekai",
  "Historical", "Horror", "Martial Arts", "Mecha", "Medical", "Mystery",
  "Philosophical", "Psychological", "Romance", "Sci-Fi", "Slice of Life",
  "Sports", "Supernatural", "Thriller", "Tragedy", "Wuxia",
];

export default function GenresPage() {
  const [allSeries, setAllSeries] = useState<Series[]>([]);
  const [selectedGenre, setSelectedGenre] = useState<string | null>(null);
  const [filteredSeries, setFilteredSeries] = useState<Series[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    async function fetchAllSeries() {
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/trending`);
        if (res.ok) {
          const data = await res.json();
          setAllSeries(data.data || []);
        }
      } catch (error) {
        console.error("Failed to fetch series:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchAllSeries();
  }, []);

  // Filter series by selected genre and remove duplicates
  useEffect(() => {
    let result: Series[];
    if (!selectedGenre) {
      // Remove duplicates by ID
      result = Array.from(
        new Map(allSeries.map((s) => [s.id, s])).values()
      );
    } else {
      const filtered = allSeries.filter((series) =>
        series.genres?.some((g) => g.toLowerCase() === selectedGenre.toLowerCase())
      );
      // Remove duplicates by ID
      result = Array.from(
        new Map(filtered.map((s) => [s.id, s])).values()
      );
    }
    setFilteredSeries(result);
    setCurrentPage(1); // Reset to page 1 when filter changes
  }, [selectedGenre, allSeries]);

  // Get unique genres from all series
  const availableGenres = Array.from(
    new Set(
      allSeries.flatMap((s) => s.genres || [])
    )
  ).sort();

  // Get genre count
  const getGenreCount = (genre: string) => {
    return allSeries.filter((s) =>
      s.genres?.some((g) => g.toLowerCase() === genre.toLowerCase())
    ).length;
  };

  // Pagination
  const totalPages = Math.ceil(filteredSeries.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const paginatedSeries = filteredSeries.slice(startIndex, endIndex);

  const goToPage = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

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

  if (loading) {
    return (
      <div className="min-h-screen bg-background pt-24 px-4 pb-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-3 mb-8">
            <Tag size={28} className="text-[#E91E63]" />
            <h1 className="text-3xl font-bold text-foreground">Browse by Genre</h1>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <div className="aspect-[3/4] bg-[#1A1A1A] rounded-sm animate-pulse" />
                <div className="h-4 bg-[#1A1A1A] rounded animate-pulse w-3/4" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pt-24 px-4 pb-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <Tag size={28} className="text-[#E91E63]" />
          <h1 className="text-3xl font-bold text-foreground">Browse by Genre</h1>
        </div>

        {/* Search */}
        <div className="mb-8">
          <div className="relative max-w-md">
            <Search size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="text"
              placeholder="Search genres..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-[#0A0A0A] text-foreground rounded-sm border border-[#1A1A1A] focus:outline-none focus:border-[#E91E63] transition-colors"
            />
          </div>
        </div>

        {/* Genre Tags */}
        <div className="mb-12">
          <h2 className="text-lg font-semibold text-foreground mb-4">
            {selectedGenre ? (
              <>
                <span className="text-muted">Genre: </span>
                <span className="text-[#E91E63]">{selectedGenre}</span>
                <button
                  onClick={() => setSelectedGenre(null)}
                  className="ml-3 text-sm text-muted hover:text-foreground underline"
                >
                  Clear filter
                </button>
              </>
            ) : (
              "All Genres"
            )}
          </h2>

          <div className="flex flex-wrap gap-2">
            {/* Show available genres from series, plus common genres */}
            {[...availableGenres, ...COMMON_GENRES]
              .filter((g) => !searchQuery || g.toLowerCase().includes(searchQuery.toLowerCase()))
              .sort((a, b) => a.localeCompare(b))
              .reduce((unique: string[], genre) => {
                if (!unique.includes(genre)) {
                  unique.push(genre);
                }
                return unique;
              }, [])
              .map((genre) => {
                const count = getGenreCount(genre);
                const isSelected = selectedGenre?.toLowerCase() === genre.toLowerCase();
                return (
                  <button
                    key={genre}
                    onClick={() => setSelectedGenre(isSelected ? null : genre)}
                    disabled={count === 0}
                    className={`px-4 py-2 rounded-sm text-sm font-medium transition-colors ${
                      isSelected
                        ? "bg-[#E91E63] text-white"
                        : count > 0
                          ? "bg-[#1A1A1A] text-foreground hover:bg-[#252525]"
                          : "bg-[#0A0A0A] text-muted cursor-not-allowed"
                    }`}
                  >
                    {genre} ({count})
                  </button>
                );
              })}
          </div>
        </div>

        {/* Results Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-foreground">
            {selectedGenre ? (
              <>{filteredSeries.length} series found for "{selectedGenre}"</>
            ) : (
              <>{filteredSeries.length} series total</>
            )}
          </h2>
          {totalPages > 1 && (
            <div className="text-sm text-muted">
              Page {currentPage} of {totalPages}
            </div>
          )}
        </div>

        {/* Empty State */}
        {filteredSeries.length === 0 && !loading && (
          <div className="flex flex-col items-center justify-center py-24">
            <Tag size={64} className="text-muted mb-4" />
            <h2 className="text-2xl font-bold text-foreground mb-2">No series found</h2>
            <p className="text-muted">Try selecting a different genre</p>
          </div>
        )}

        {/* Series Grid */}
        {paginatedSeries.length > 0 && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-8">
              {paginatedSeries.map((series) => (
                <SeriesCard
                  key={series.id}
                  id={series.id}
                  title={series.title}
                  coverUrl={series.coverImage}
                  type={series.type}
                  status={series.status}
                />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex flex-col items-center gap-4 pt-6 border-t border-[#1A1A1A]">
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
                  Showing {startIndex + 1}-{Math.min(endIndex, filteredSeries.length)} of {filteredSeries.length}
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
          </>
        )}
      </div>
    </div>
  );
}
