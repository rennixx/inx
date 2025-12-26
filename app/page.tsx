"use client";

import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import HeroCarousel from "@/components/HeroCarousel";
import RecentUpdates from "@/components/RecentUpdates";
import DailyTrending from "@/components/DailyTrending";
import PopularSidebar from "@/components/PopularSidebar";
import SeriesCard from "@/components/SeriesCard";
import MasonryGrid from "@/components/MasonryGrid";
import SectionHeader from "@/components/SectionHeader";

interface Series {
  id: string;
  title: string;
  coverImage: string;
  description?: string;
  type?: string;
  status?: string;
  year?: number;
}

export default function Home() {
  const [heroSeries, setHeroSeries] = useState<Series[]>([]);
  const [recommendations, setRecommendations] = useState<Series[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/trending`);
        const data = await response.json();
        const allSeries = data.data || [];

        // First 5 for hero carousel
        setHeroSeries(allSeries.slice(0, 5));

        // Random 12-16 for recommendations (skip first 20 to avoid duplicates with recent/trending)
        const shuffled = [...allSeries].slice(20).sort(() => Math.random() - 0.5);
        setRecommendations(shuffled.slice(0, 16));
      } catch (error) {
        console.error("Failed to fetch data:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Carousel */}
      {!loading && <HeroCarousel series={heroSeries} />}

      {/* Main Content Area with Sidebar */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex gap-8">
          {/* Main Content */}
          <div className="flex-1 min-w-0">
            {/* Recent Updates */}
            <RecentUpdates />

            {/* Daily Trending */}
            <DailyTrending />

            {/* Recommendations */}
            {!loading && recommendations.length > 0 && (
              <section className="mt-12">
                <SectionHeader
                  title="Recommended for You"
                  icon={<Sparkles size={20} />}
                  viewAllLink="/discovery"
                />
                <MasonryGrid>
                  {recommendations.map((item) => (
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
              </section>
            )}
          </div>

          {/* Sidebar */}
          <aside className="hidden lg:block w-72 flex-shrink-0">
            <div className="sticky top-24">
              <PopularSidebar />
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
