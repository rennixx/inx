"use client";

import { useEffect, useState } from "react";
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

export default function RecentUpdates() {
  const [series, setSeries] = useState<Series[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchRecent() {
      try {
        setLoading(true);
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/trending`);
        const data = await res.json();
        // Get first 6-8 series as "recent updates"
        setSeries((data.data || []).slice(0, 8));
      } catch {
        // Fallback to empty array on error
        setSeries([]);
      } finally {
        setLoading(false);
      }
    }

    fetchRecent();
  }, []);

  if (loading) {
    return (
      <section>
        <SectionHeader title="Recent Updates" />
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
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
    <section>
      <SectionHeader title="Recent Updates" viewAllLink="/discovery" />
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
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
      </div>
    </section>
  );
}
