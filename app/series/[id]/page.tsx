"use client";

import { useCallback, useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { ArrowLeft, BookOpen, Calendar, Clock, Bookmark, Play, Tag, Globe, Calendar as CalendarIcon } from "lucide-react";

interface SeriesPageProps {
  params: Promise<{
    id: string;
  }>;
}

interface Series {
  id: string;
  title: string;
  coverImage: string;
  description?: string;
  type?: string;
  status?: string;
  author?: string;
  updatedAt?: string;
  genres?: string[];
  altTitles?: string[];
  year?: number;
  originalLanguage?: string;
}

interface Chapter {
  id: string;
  chapterNumber: number;
  title: string;
  releaseDate: string;
}

export default function SeriesPage({ params }: SeriesPageProps) {
  const { id } = use(params);
  const router = useRouter();
  const [series, setSeries] = useState<Series | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [loading, setLoading] = useState(true);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);

  // Reading progress state
  const [lastReadChapter, setLastReadChapter] = useState<string | null>(null);

  const fetchChapters = useCallback(async () => {
    try {
      const chaptersRes = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/manga/${id}/chapters?limit=10000`
      );

      if (chaptersRes.ok) {
        const chaptersData = await chaptersRes.json();
        setChapters(chaptersData.chapters || []);
      } else {
        // Fallback to mock chapters
        const mockChapters = Array.from({ length: 30 }, (_, i) => ({
          id: `ch-${i + 1}`,
          chapterNumber: i + 1,
          title: `Chapter ${i + 1}`,
          releaseDate: new Date(Date.now() - (30 - i) * 3600000).toISOString(),
        }));
        setChapters(mockChapters);
      }
    } catch (error) {
      console.error("Failed to fetch chapters:", error);
    }
  }, [id]);

  useEffect(() => {
    async function fetchSeriesData() {
      try {
        // Fetch series details
        const seriesRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/titles/${id}`);
        if (seriesRes.ok) {
          const seriesData = await seriesRes.json();
          setSeries(seriesData);
        }

        // Fetch all chapters
        await fetchChapters();

        // Load bookmark status
        const bookmarks = JSON.parse(localStorage.getItem("bookmarks") || "[]");
        setIsBookmarked(bookmarks.includes(id));

        // Load last read chapter
        const history = JSON.parse(localStorage.getItem("history") || "{}");
        if (history[id]) {
          setLastReadChapter(history[id]);
        }
      } catch (error) {
        console.error("Failed to fetch series:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchSeriesData();
  }, [id, fetchChapters]);

  const handleChapterClick = (chapterId: string) => {
    // Save to history
    const history = JSON.parse(localStorage.getItem("history") || "{}");
    history[id] = chapterId;
    localStorage.setItem("history", JSON.stringify(history));
    setLastReadChapter(chapterId);

    router.push(`/reader/${chapterId}?series=${id}`);
  };

  const toggleBookmark = () => {
    const bookmarks = JSON.parse(localStorage.getItem("bookmarks") || "[]");
    if (isBookmarked) {
      const newBookmarks = bookmarks.filter((b: string) => b !== id);
      localStorage.setItem("bookmarks", JSON.stringify(newBookmarks));
      setIsBookmarked(false);
    } else {
      bookmarks.push(id);
      localStorage.setItem("bookmarks", JSON.stringify(bookmarks));
      setIsBookmarked(true);
    }
  };

  const startReading = () => {
    // If there's a last read chapter, continue from there
    if (lastReadChapter) {
      router.push(`/reader/${lastReadChapter}?series=${id}`);
    } else if (chapters.length > 0) {
      // Otherwise start from the first chapter
      handleChapterClick(chapters[0].id);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-foreground">Loading...</div>
      </div>
    );
  }

  if (!series) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center">
        <p className="text-muted mb-4">Series not found</p>
        <button
          onClick={() => router.back()}
          className="px-4 py-2 bg-accent text-white rounded-sm"
        >
          Go Back
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pt-20 px-4 pb-8">
      <div className="max-w-6xl mx-auto">
        {/* Back Button */}
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-muted hover:text-foreground mb-6 transition-colors"
        >
          <ArrowLeft size={20} />
          <span>Back</span>
        </button>

        {/* Series Header */}
        <div className="flex flex-col md:flex-row gap-8 mb-12">
          {/* Cover */}
          <div className="relative w-48 h-64 flex-shrink-0 mx-auto md:mx-0">
            <Image
              src={`${process.env.NEXT_PUBLIC_API_URL}/api/proxy?url=${encodeURIComponent(series.coverImage)}`}
              alt={series.title}
              fill
              sizes="192px"
              className="object-cover rounded-sm"
              unoptimized
            />
          </div>

          {/* Info */}
          <div className="flex-1">
            <h1 className="text-3xl font-bold text-foreground mb-4">{series.title}</h1>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3 mb-6">
              <button
                onClick={startReading}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#E91E63] hover:bg-[#D81B60] text-white font-medium rounded-sm transition-colors"
              >
                <Play size={18} />
                {lastReadChapter ? "Continue Reading" : "Start Reading"}
              </button>
              <button
                onClick={toggleBookmark}
                className={`inline-flex items-center gap-2 px-6 py-2.5 font-medium rounded-sm transition-colors ${
                  isBookmarked
                    ? "bg-[#E91E63] text-white hover:bg-[#D81B60]"
                    : "bg-[#1A1A1A] text-foreground hover:bg-[#252525]"
                }`}
              >
                <Bookmark size={18} fill={isBookmarked ? "currentColor" : "none"} />
                {isBookmarked ? "Bookmarked" : "Bookmark"}
              </button>
            </div>

            {/* Type and Status Badges */}
            <div className="flex flex-wrap gap-3 mb-6">
              {series.type && (
                <span className="px-3 py-1 bg-[#1A1A1A] text-foreground text-sm rounded-sm">
                  {series.type}
                </span>
              )}
              {series.status && (
                <span className="px-3 py-1 bg-[#1A1A1A] text-foreground text-sm rounded-sm capitalize">
                  {series.status.toLowerCase()}
                </span>
              )}
              {chapters.length > 0 && (
                <span className="px-3 py-1 bg-[#1A1A1A] text-foreground text-sm rounded-sm">
                  {chapters.length} Chapters
                </span>
              )}
            </div>

            {/* Genres */}
            {series.genres && series.genres.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-6">
                <Tag size={16} className="text-muted mt-1" />
                {series.genres.slice(0, 8).map((genre) => (
                  <span
                    key={genre}
                    className="px-3 py-1 bg-[#0A0A0A] text-muted text-sm rounded-sm hover:text-foreground hover:bg-[#1A1A1A] transition-colors cursor-pointer"
                  >
                    {genre}
                  </span>
                ))}
              </div>
            )}

            {/* Description */}
            {series.description && (
              <div className="mb-6">
                <p className={`text-muted leading-relaxed ${!isDescriptionExpanded && "line-clamp-3"}`}>
                  {series.description}
                </p>
                {series.description.length > 200 && (
                  <button
                    onClick={() => setIsDescriptionExpanded(!isDescriptionExpanded)}
                    className="text-[#E91E63] hover:text-[#D81B60] text-sm font-medium mt-2 transition-colors"
                  >
                    {isDescriptionExpanded ? "Show Less" : "Read More"}
                  </button>
                )}
              </div>
            )}

            {/* Alternative Titles */}
            {series.altTitles && series.altTitles.length > 0 && (
              <div className="mb-6">
                <h3 className="text-sm font-medium text-foreground mb-2">Alternative Titles</h3>
                <div className="flex flex-wrap gap-2">
                  {series.altTitles.slice(0, 4).map((altTitle, index) => (
                    <span
                      key={index}
                      className="px-3 py-1 bg-[#1A1A1A] text-muted text-sm rounded-sm"
                    >
                      {altTitle}
                    </span>
                  ))}
                  {series.altTitles.length > 4 && (
                    <span className="px-3 py-1 bg-[#1A1A1A] text-muted text-sm rounded-sm">
                      +{series.altTitles.length - 4} more
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Metadata */}
            <div className="flex flex-wrap items-center gap-4 text-sm text-muted mb-6">
              {series.author && (
                <div className="flex items-center gap-2">
                  <BookOpen size={16} />
                  <span>{series.author}</span>
                </div>
              )}
              {series.year && (
                <div className="flex items-center gap-2">
                  <CalendarIcon size={16} />
                  <span>{series.year}</span>
                </div>
              )}
              {series.originalLanguage && (
                <div className="flex items-center gap-2">
                  <Globe size={16} />
                  <span className="uppercase">{series.originalLanguage}</span>
                </div>
              )}
              {series.updatedAt && (
                <div className="flex items-center gap-2">
                  <Clock size={16} />
                  <span>
                    Updated {new Date(series.updatedAt).toLocaleDateString()}
                  </span>
                </div>
              )}
            </div>

            {/* Reading Progress */}
            {lastReadChapter && (
              <div className="mt-6 p-4 bg-[#0A0A0A] rounded-sm">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-muted">Reading Progress</span>
                  <span className="text-sm text-foreground font-medium">In Progress</span>
                </div>
                <div className="w-full h-2 bg-[#1A1A1A] rounded-full overflow-hidden">
                  <div className="h-full bg-[#E91E63] rounded-full" style={{ width: "25%" }} />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Chapters List */}
        <div id="chapters-list" className="bg-[#0A0A0A] rounded-sm p-6">
          {/* Header */}
          <div className="mb-4">
            <h2 className="text-xl font-bold text-foreground">
              Chapters ({chapters.length} total)
            </h2>
          </div>

          {/* Chapters Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
            {chapters.map((chapter) => {
              const isLastRead = chapter.id === lastReadChapter;
              return (
                <button
                  key={chapter.id}
                  onClick={() => handleChapterClick(chapter.id)}
                  className={`px-4 py-3 text-sm rounded-sm transition-colors focus:outline-none focus:ring-2 focus:ring-[#E91E63] text-left relative ${
                    isLastRead
                      ? "bg-[#E91E63]/20 text-[#E91E63] ring-1 ring-[#E91E63]"
                      : "bg-[#1A1A1A] hover:bg-[#252525] text-foreground"
                  }`}
                >
                  <div className="font-medium truncate">
                    Ch. {chapter.chapterNumber}
                    {chapter.title && !chapter.title.startsWith(`Chapter ${chapter.chapterNumber}`) && (
                      <> - {chapter.title}</>
                    )}
                  </div>
                  <div className="text-xs mt-1 flex items-center gap-1 text-muted">
                    <Calendar size={12} />
                    {new Date(chapter.releaseDate).toLocaleDateString()}
                  </div>
                  {isLastRead && (
                    <span className="absolute top-1 right-1 w-2 h-2 bg-[#E91E63] rounded-full" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
