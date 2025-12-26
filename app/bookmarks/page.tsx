"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Bookmark, Trash2 } from "lucide-react";
import SeriesCard from "@/components/SeriesCard";
import MasonryGrid from "@/components/MasonryGrid";

interface Series {
  id: string;
  title: string;
  coverImage: string;
  type?: string;
  status?: string;
}

export default function BookmarksPage() {
  const [bookmarks, setBookmarks] = useState<Series[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchBookmarks() {
      try {
        // Get bookmark IDs from localStorage
        const bookmarkIds = JSON.parse(localStorage.getItem("bookmarks") || "[]");

        if (bookmarkIds.length === 0) {
          setBookmarks([]);
          setLoading(false);
          return;
        }

        // Fetch series details for each bookmarked ID
        const seriesPromises = bookmarkIds.map(async (id: string) => {
          const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/titles/${id}`);
          if (res.ok) {
            return await res.json();
          }
          return null;
        });

        const results = await Promise.all(seriesPromises);
        const validSeries = results.filter((s) => s !== null);
        // Remove duplicates by ID
        const uniqueSeries = Array.from(
          new Map(validSeries.map((s) => [s.id, s])).values()
        );
        setBookmarks(uniqueSeries);
      } catch (error) {
        console.error("Failed to fetch bookmarks:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchBookmarks();
  }, []);

  const removeBookmark = (id: string) => {
    const storedBookmarks = JSON.parse(localStorage.getItem("bookmarks") || "[]");
    const newBookmarks = storedBookmarks.filter((b: string) => b !== id);
    localStorage.setItem("bookmarks", JSON.stringify(newBookmarks));
    setBookmarks(bookmarks.filter((s) => s.id !== id));
  };

  const clearAll = () => {
    if (confirm("Are you sure you want to remove all bookmarks?")) {
      localStorage.setItem("bookmarks", "[]");
      setBookmarks([]);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background pt-24 px-4 pb-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <h1 className="text-3xl font-bold text-foreground">My Bookmarks</h1>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <div className="aspect-[3/4] bg-[#1A1A1A] rounded-sm animate-pulse" />
                <div className="h-4 bg-[#1A1A1A] rounded animate-pulse w-3/4" />
                <div className="h-3 bg-[#1A1A1A] rounded animate-pulse w-1/2" />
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
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <Bookmark size={28} className="text-[#E91E63]" />
            <h1 className="text-3xl font-bold text-foreground">My Bookmarks</h1>
            <span className="px-3 py-1 bg-[#1A1A1A] text-muted text-sm rounded-sm">
              {bookmarks.length} {bookmarks.length === 1 ? "item" : "items"}
            </span>
          </div>
          {bookmarks.length > 0 && (
            <button
              onClick={clearAll}
              className="flex items-center gap-2 px-4 py-2 bg-[#1A1A1A] hover:bg-red-900/30 text-muted hover:text-red-400 text-sm rounded-sm transition-colors"
            >
              <Trash2 size={16} />
              Clear All
            </button>
          )}
        </div>

        {/* Empty State */}
        {bookmarks.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24">
            <Bookmark size={64} className="text-muted mb-4" />
            <h2 className="text-2xl font-bold text-foreground mb-2">No bookmarks yet</h2>
            <p className="text-muted mb-8">Start bookmarking your favorite series to see them here</p>
            <Link
              href="/discovery"
              className="px-6 py-3 bg-[#E91E63] hover:bg-[#D81B60] text-white font-medium rounded-sm transition-colors"
            >
              Discover Series
            </Link>
          </div>
        )}

        {/* Bookmarks Grid */}
        {bookmarks.length > 0 && (
          <MasonryGrid>
            {bookmarks.map((series) => (
              <div key={series.id} className="group relative">
                <SeriesCard
                  id={series.id}
                  title={series.title}
                  coverUrl={series.coverImage}
                  type={series.type}
                  status={series.status}
                />
                {/* Quick Remove Button */}
                <button
                  onClick={() => removeBookmark(series.id)}
                  className="absolute top-2 right-2 w-8 h-8 bg-black/70 hover:bg-red-900/80 text-white rounded-sm opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                  aria-label="Remove bookmark"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </MasonryGrid>
        )}
      </div>
    </div>
  );
}
