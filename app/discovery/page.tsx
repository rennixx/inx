"use client";

import { useCallback, useEffect, useState } from "react";
import SeriesCard from "@/components/SeriesCard";
import MasonryGrid from "@/components/MasonryGrid";
import SeriesFilters, { SeriesType, SeriesStatus } from "@/components/SeriesFilters";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface Series {
  id: string;
  title: string;
  coverImage: string;
  type: string;
  status: string;
  year?: number;
}

const SERIES_PER_PAGE = 30;

export default function DiscoveryPage() {
  const [series, setSeries] = useState<Series[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingPage, setLoadingPage] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Filter state
  const [selectedType, setSelectedType] = useState<SeriesType>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<SeriesStatus>("ALL");
  const [selectedYear, setSelectedYear] = useState<number | null>(null);

  const totalPages = Math.ceil(totalItems / SERIES_PER_PAGE);

  const fetchSeries = useCallback(async (page: number, type: SeriesType, status: SeriesStatus, year: number | null) => {
    try {
      setLoadingPage(page === 1); // Only show main loading on first page
      const offset = (page - 1) * SERIES_PER_PAGE;

      // Build query parameters
      const params = new URLSearchParams({
        limit: SERIES_PER_PAGE.toString(),
        offset: offset.toString(),
      });

      // Add type filter if not ALL
      if (type !== "ALL") {
        params.append("type", type);
      }

      // Add status filter if not ALL
      if (status !== "ALL") {
        params.append("status", status);
      }

      // Add year filter if set
      if (year !== null) {
        params.append("year", year.toString());
      }

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/series?${params.toString()}`
      );

      if (response.ok) {
        const data = await response.json();
        setSeries(data.data || []);
        setTotalItems(data.total || 0);
      } else {
        console.error("Failed to fetch series");
      }
    } catch (error) {
      console.error("Failed to fetch series:", error);
    } finally {
      setLoading(false);
      setLoadingPage(false);
    }
  }, []);

  useEffect(() => {
    fetchSeries(1, selectedType, selectedStatus, selectedYear);
  }, [fetchSeries, selectedType, selectedStatus, selectedYear]);

  const goToPage = (page: number) => {
    if (page >= 1 && page <= totalPages && !loadingPage) {
      setCurrentPage(page);
      fetchSeries(page, selectedType, selectedStatus, selectedYear);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleTypeChange = (type: SeriesType) => {
    setSelectedType(type);
    setCurrentPage(1); // Reset to first page when filter changes
  };

  const handleStatusChange = (status: SeriesStatus) => {
    setSelectedStatus(status);
    setCurrentPage(1); // Reset to first page when filter changes
  };

  const handleYearChange = (year: number | null) => {
    setSelectedYear(year);
    setCurrentPage(1); // Reset to first page when filter changes
  };

  const handleClearFilters = () => {
    setSelectedType("ALL");
    setSelectedStatus("ALL");
    setSelectedYear(null);
    setCurrentPage(1);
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

  if (loading) {
    return (
      <div className="min-h-screen pt-20 px-4">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl font-bold text-foreground mb-6">Discovery</h1>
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

  const startSeries = (currentPage - 1) * SERIES_PER_PAGE + 1;
  const endSeries = Math.min(currentPage * SERIES_PER_PAGE, totalItems);

  return (
    <div className="min-h-screen pt-20">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 px-4 mb-6">
          <h1 className="text-2xl font-bold text-foreground">Discovery</h1>
          <div className="text-sm text-muted">
            Showing {totalItems > 0 ? startSeries : 0}-{endSeries} of {totalItems.toLocaleString()} series
          </div>
        </div>

        {/* Filters */}
        <div className="px-4">
          <SeriesFilters
            selectedType={selectedType}
            selectedStatus={selectedStatus}
            selectedYear={selectedYear}
            onTypeChange={handleTypeChange}
            onStatusChange={handleStatusChange}
            onYearChange={handleYearChange}
            onClearFilters={handleClearFilters}
            totalCount={totalItems}
          />
        </div>

        {/* Series Grid */}
        {loadingPage ? (
          <MasonryGrid>
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <div className="aspect-[3/4] bg-[#1A1A1A] rounded-sm animate-pulse" />
                <div className="h-4 bg-[#1A1A1A] rounded animate-pulse w-3/4" />
                <div className="h-3 bg-[#1A1A1A] rounded animate-pulse w-1/2" />
              </div>
            ))}
          </MasonryGrid>
        ) : (
          <MasonryGrid>
            {series.map((item) => (
              <SeriesCard
                key={item.id}
                id={item.id}
                title={item.title}
                coverUrl={item.coverImage}
                type={item.type}
                status={item.status}
                year={item.year}
              />
            ))}
          </MasonryGrid>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex flex-col items-center gap-4 py-8 px-4">
            {/* Page Numbers */}
            <div className="flex items-center gap-2 flex-wrap justify-center">
              {/* Previous Button */}
              <button
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage === 1 || loadingPage}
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
                    disabled={loadingPage}
                    className={`min-w-[40px] h-10 px-3 rounded-sm text-sm font-medium transition-colors ${
                      currentPage === page
                        ? "bg-[#E91E63] text-white"
                        : "bg-[#1A1A1A] hover:bg-[#252525] text-foreground"
                    } ${loadingPage ? "opacity-50 cursor-not-allowed" : ""}`}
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
                disabled={currentPage === totalPages || loadingPage}
                className="p-2 rounded-sm bg-[#1A1A1A] hover:bg-[#252525] disabled:opacity-50 disabled:cursor-not-allowed text-foreground transition-colors"
                aria-label="Next page"
              >
                <ChevronRight size={16} />
              </button>
            </div>

            {/* Page Info */}
            <div className="text-sm text-muted">
              Page {currentPage} of {totalPages.toLocaleString()}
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
