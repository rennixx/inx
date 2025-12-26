"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { History, Clock, Trash2, Play, BookOpen } from "lucide-react";
import SeriesCard from "@/components/SeriesCard";
import MasonryGrid from "@/components/MasonryGrid";
import Image from "next/image";

interface HistoryEntry {
  seriesId: string;
  chapterId: string;
  timestamp: number;
  series?: {
    id: string;
    title: string;
    coverImage: string;
    type?: string;
    status?: string;
    description?: string;
    author?: string;
  };
  chapterInfo?: {
    id: string;
    chapterNumber: number;
    title: string;
  };
}

export default function HistoryPage() {
  const router = useRouter();
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchHistory() {
      try {
        // Get history from localStorage
        const storedHistory = JSON.parse(localStorage.getItem("history") || "{}");

        // Convert to array
        const historyArray = Object.entries(storedHistory).map(([seriesId, chapterId]) => ({
          seriesId,
          chapterId: chapterId as string,
          timestamp: Date.now(), // Using current time as fallback
        }));

        // Reverse to show most recently read first
        historyArray.reverse();

        if (historyArray.length === 0) {
          setHistory([]);
          setLoading(false);
          return;
        }

        // Fetch series details and chapter info for each history entry
        const entriesWithDetails = await Promise.all(
          historyArray.map(async (entry) => {
            // Fetch series details
            const seriesRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/titles/${entry.seriesId}`);
            if (!seriesRes.ok) return null;
            const series = await seriesRes.json();

            // Try to get chapter info (we'll need to fetch chapters to find the current one)
            const chaptersRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/manga/${entry.seriesId}/chapters?limit=500`);
            let chapterInfo;
            if (chaptersRes.ok) {
              const chaptersData = await chaptersRes.json();
              const chapter = chaptersData.chapters?.find((ch: any) => ch.id === entry.chapterId);
              if (chapter) {
                chapterInfo = {
                  id: chapter.id,
                  chapterNumber: chapter.chapterNumber,
                  title: chapter.title,
                };
              }
            }

            return {
              ...entry,
              series,
              chapterInfo,
            };
          })
        );

        const validHistory = entriesWithDetails.filter((h) => h !== null);
        setHistory(validHistory as HistoryEntry[]);
      } catch (error) {
        console.error("Failed to fetch history:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchHistory();
  }, []);

  const removeFromHistory = (seriesId: string) => {
    const storedHistory = JSON.parse(localStorage.getItem("history") || "{}");
    delete storedHistory[seriesId];
    localStorage.setItem("history", JSON.stringify(storedHistory));
    setHistory(history.filter((h) => h.seriesId !== seriesId));
  };

  const clearAll = () => {
    if (confirm("Are you sure you want to clear all reading history?")) {
      localStorage.setItem("history", "{}");
      setHistory([]);
    }
  };

  const continueReading = (entry: HistoryEntry) => {
    router.push(`/reader/${entry.chapterId}?series=${entry.seriesId}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background pt-24 px-4 pb-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <h1 className="text-3xl font-bold text-foreground">Reading History</h1>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="bg-[#0A0A0A] rounded-sm p-4">
                <div className="flex gap-4">
                  <div className="w-20 h-28 bg-[#1A1A1A] rounded-sm animate-pulse flex-shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-[#1A1A1A] rounded animate-pulse w-3/4" />
                    <div className="h-3 bg-[#1A1A1A] rounded animate-pulse w-1/2" />
                    <div className="h-3 bg-[#1A1A1A] rounded animate-pulse w-1/3" />
                  </div>
                </div>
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
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            <History size={28} className="text-[#E91E63]" />
            <h1 className="text-3xl font-bold text-foreground">Reading History</h1>
            <span className="px-3 py-1 bg-[#1A1A1A] text-muted text-sm rounded-sm">
              {history.length} {history.length === 1 ? "item" : "items"}
            </span>
          </div>
          {history.length > 0 && (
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
        {history.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24">
            <History size={64} className="text-muted mb-4" />
            <h2 className="text-2xl font-bold text-foreground mb-2">No reading history yet</h2>
            <p className="text-muted mb-8">Start reading series to track your progress here</p>
            <Link
              href="/discovery"
              className="px-6 py-3 bg-[#E91E63] hover:bg-[#D81B60] text-white font-medium rounded-sm transition-colors"
            >
              Discover Series
            </Link>
          </div>
        )}

        {/* History List */}
        {history.length > 0 && (
          <div className="space-y-4">
            {history.map((entry) => (
              entry.series && (
                <div
                  key={entry.seriesId}
                  className="bg-[#0A0A0A] rounded-sm p-4 sm:p-6 hover:bg-[#0F0F0F] transition-colors group"
                >
                  <div className="flex flex-col sm:flex-row gap-4 sm:gap-6">
                    {/* Cover Image */}
                    <Link
                      href={`/series/${entry.seriesId}`}
                      className="relative w-24 h-36 sm:w-32 sm:h-44 flex-shrink-0 mx-auto sm:mx-0"
                    >
                      <Image
                        src={`${process.env.NEXT_PUBLIC_API_URL}/api/proxy?url=${encodeURIComponent(entry.series.coverImage)}`}
                        alt={entry.series.title}
                        fill
                        sizes="128px"
                        className="object-cover rounded-sm"
                        unoptimized
                      />
                      {/* Reading Badge */}
                      <div className="absolute top-2 left-2 px-2 py-1 bg-[#E91E63] text-white text-xs font-medium rounded-sm">
                        Reading
                      </div>
                    </Link>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      {/* Title and Remove Button */}
                      <div className="flex items-start justify-between gap-4 mb-3">
                        <div className="flex-1 min-w-0">
                          <Link
                            href={`/series/${entry.seriesId}`}
                            className="text-lg font-bold text-foreground hover:text-[#E91E63] transition-colors line-clamp-2"
                          >
                            {entry.series.title}
                          </Link>
                          {entry.series.author && (
                            <p className="text-sm text-muted mt-1 flex items-center gap-1">
                              <BookOpen size={14} />
                              {entry.series.author}
                            </p>
                          )}
                        </div>
                        <button
                          onClick={() => removeFromHistory(entry.seriesId)}
                          className="flex-shrink-0 w-8 h-8 bg-[#1A1A1A] hover:bg-red-900/30 text-muted hover:text-red-400 rounded-sm transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100"
                          aria-label="Remove from history"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>

                      {/* Current Chapter Info */}
                      {entry.chapterInfo && (
                        <div className="mb-4 p-3 bg-[#1A1A1A] rounded-sm">
                          <div className="flex items-center gap-2 text-sm">
                            <Clock size={14} className="text-[#E91E63]" />
                            <span className="text-muted">Last read:</span>
                            <span className="text-foreground font-medium">
                              Chapter {entry.chapterInfo.chapterNumber}
                            </span>
                            {entry.chapterInfo.title && entry.chapterInfo.title !== `Chapter ${entry.chapterInfo.chapterNumber}` && (
                              <>
                                <span className="text-muted">-</span>
                                <span className="text-muted truncate">{entry.chapterInfo.title}</span>
                              </>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Description Preview */}
                      {entry.series.description && (
                        <p className="text-sm text-muted line-clamp-2 mb-4">
                          {entry.series.description}
                        </p>
                      )}

                      {/* Action Buttons */}
                      <div className="flex flex-wrap gap-3">
                        <button
                          onClick={() => continueReading(entry)}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-[#E91E63] hover:bg-[#D81B60] text-white text-sm font-medium rounded-sm transition-colors"
                        >
                          <Play size={14} />
                          Continue Reading
                        </button>
                        <Link
                          href={`/series/${entry.seriesId}`}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-[#1A1A1A] hover:bg-[#252525] text-foreground text-sm font-medium rounded-sm transition-colors"
                        >
                          <BookOpen size={14} />
                          View Details
                        </Link>
                        {entry.series.type && (
                          <span className="px-3 py-2 bg-[#0A0A0A] text-muted text-sm rounded-sm">
                            {entry.series.type}
                          </span>
                        )}
                        {entry.series.status && (
                          <span className="px-3 py-2 bg-[#0A0A0A] text-muted text-sm rounded-sm capitalize">
                            {entry.series.status.toLowerCase()}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
