"use client";

import { useEffect, useState } from "react";
import { TrendingUp } from "lucide-react";
import SeriesCard from "./SeriesCard";
import SectionHeader from "./SectionHeader";

interface Series {
  id: string;
  title: string;
  coverImage: string;
  type?: string;
  status?: string;
  year?: number;
}

export default function DailyTrending() {
  const [series, setSeries] = useState<Series[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchDailyTrending() {
      try {
        setLoading(true);
        // Try to get daily trending, fallback to regular trending
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/trending/daily?limit=12`
        ).catch(() =>
          fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/trending`)
        );

        const data = await res.json();
        // Get 12 series for daily trending section
        setSeries((data.data || []).slice(0, 12));
      } catch {
        setSeries([]);
      } finally {
        setLoading(false);
      }
    }

    fetchDailyTrending();
  }, []);

  if (loading) {
    return (
      <section className="mt-12">
        <SectionHeader
          title="Daily Trending"
          icon={<TrendingUp size={20} />}
          viewAllLink="/discovery"
        />
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="aspect-[3/4] bg-[#1A1A1A] rounded-sm animate-pulse" />
              <div className="h-4 bg-[#1A1A1A] rounded animate-pulse w-3/4" />
              <div className="h-3 bg-[#1A1A1A] rounded animate-pulse w-1/2" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (series.length === 0) {
    return null;
  }

  return (
    <section className="mt-12">
      <SectionHeader
        title="Daily Trending"
        icon={<TrendingUp size={20} />}
        viewAllLink="/discovery"
      />
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
        {series.map((item, index) => (
          <div key={item.id} className="relative">
            {/* Trending rank badge */}
            <div className="absolute -top-2 -left-2 z-10 w-8 h-8 rounded-full bg-[#E91E63] text-white text-sm font-bold flex items-center justify-center">
              {index + 1}
            </div>
            <SeriesCard
              id={item.id}
              title={item.title}
              coverUrl={item.coverImage}
              type={item.type}
              status={item.status}
              year={item.year}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
