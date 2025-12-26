"use client";

import { useState, useEffect } from "react";
import { TrendingUp } from "lucide-react";
import Link from "next/link";
import Image from "next/image";

interface Series {
  id: string;
  title: string;
  coverImage: string;
  views?: number;
}

interface PopularSidebarProps {
  className?: string;
}

type Period = "day" | "week" | "month";

export default function PopularSidebar({ className = "" }: PopularSidebarProps) {
  const [activePeriod, setActivePeriod] = useState<Period>("day");
  const [data, setData] = useState<Record<Period, Series[]>>({
    day: [],
    week: [],
    month: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchPopular() {
      try {
        setLoading(true);
        const promises: Promise<void>[] = [];

        (["day", "week", "month"] as Period[]).forEach((period) => {
          promises.push(
            fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/popular?period=${period}&limit=10`)
              .then((res) => res.json())
              .then((json) => {
                setData((prev) => ({
                  ...prev,
                  [period]: json.data || [],
                }));
              })
              .catch(() => {
                // Fallback to trending if popular endpoint fails
                return fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/trending`)
                  .then((res) => res.json())
                  .then((json) => {
                    setData((prev) => ({
                      ...prev,
                      [period]: (json.data || []).slice(0, 10),
                    }));
                  });
              })
          );
        });

        await Promise.all(promises);
      } finally {
        setLoading(false);
      }
    }

    fetchPopular();
  }, []);

  const tabs: { key: Period; label: string }[] = [
    { key: "day", label: "Day" },
    { key: "week", label: "Week" },
    { key: "month", label: "Month" },
  ];

  const formatViews = (views: number) => {
    if (views >= 1000000) {
      return `${(views / 1000000).toFixed(1)}M`;
    }
    if (views >= 1000) {
      return `${(views / 1000).toFixed(1)}K`;
    }
    return views.toString();
  };

  return (
    <div className={`bg-[#0A0A0A] rounded-sm p-4 ${className}`}>
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <TrendingUp className="text-[#E91E63]" size={20} />
        <h3 className="text-lg font-bold text-foreground">Popular</h3>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-4 bg-[#1A1A1A] rounded-sm p-1">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActivePeriod(tab.key)}
            className={`flex-1 px-3 py-2 text-sm font-medium rounded-sm transition-colors ${
              activePeriod === tab.key
                ? "bg-[#E91E63] text-white"
                : "text-muted hover:text-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="flex gap-3 animate-pulse">
              <div className="w-6 h-6 bg-[#1A1A1A] rounded flex-shrink-0" />
              <div className="w-12 h-16 bg-[#1A1A1A] rounded-sm flex-shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-[#1A1A1A] rounded w-full" />
                <div className="h-3 bg-[#1A1A1A] rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {data[activePeriod].map((series, index) => {
            const proxyUrl = `${process.env.NEXT_PUBLIC_API_URL}/api/proxy?url=${encodeURIComponent(series.coverImage)}`;

            return (
              <Link
                key={series.id}
                href={`/series/${series.id}`}
                className="flex gap-3 p-2 rounded-sm bg-[#1A1A1A] hover:bg-[#252525] transition-colors group"
              >
                {/* Rank */}
                <div
                  className={`flex-shrink-0 w-6 h-6 rounded flex items-center justify-center text-xs font-bold ${
                    index === 0
                      ? "bg-yellow-500 text-black"
                      : index === 1
                        ? "bg-gray-400 text-black"
                        : index === 2
                          ? "bg-amber-700 text-white"
                          : "bg-[#0A0A0A] text-muted"
                  }`}
                >
                  {index + 1}
                </div>

                {/* Cover Image */}
                <div className="relative w-12 h-16 flex-shrink-0 overflow-hidden rounded-sm bg-[#0A0A0A]">
                  <Image
                    src={proxyUrl}
                    alt={series.title}
                    fill
                    sizes="48px"
                    className="object-cover"
                    unoptimized
                  />
                </div>

                {/* Title and Views */}
                <div className="flex-1 min-w-0 flex flex-col justify-center">
                  <h4 className="text-sm font-medium text-foreground group-hover:text-[#E91E63] transition-colors line-clamp-2">
                    {series.title}
                  </h4>
                  {series.views && (
                    <p className="text-xs text-muted mt-1">
                      {formatViews(series.views)} reads
                    </p>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
