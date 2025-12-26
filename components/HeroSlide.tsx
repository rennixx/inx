import Image from "next/image";
import Link from "next/link";

interface HeroSlideProps {
  id: string;
  title: string;
  coverImage: string;
  description?: string;
  type?: string;
  status?: string;
  year?: number;
  rank: number;
}

export default function HeroSlide({
  id,
  title,
  coverImage,
  description,
  type,
  status,
  year,
  rank,
}: HeroSlideProps) {
  return (
    <div className="relative w-full h-[400px] md:h-[500px] lg:h-[600px]">
      {/* Background Image with Overlay */}
      <div className="absolute inset-0">
        <Image
          src={`${process.env.NEXT_PUBLIC_API_URL}/api/proxy?url=${encodeURIComponent(coverImage)}`}
          alt={title}
          fill
          sizes="100vw"
          className="object-cover"
          unoptimized
          priority={rank <= 2}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/70 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
      </div>

      {/* Content */}
      <div className="relative z-10 h-full flex items-center">
        <div className="max-w-7xl mx-auto px-4 w-full">
          <div className="max-w-2xl">
            {/* Type and Status Badges */}
            <div className="flex gap-2 mb-4">
              {type && (
                <span className="px-3 py-1 bg-[#1A1A1A] text-foreground text-sm rounded-sm">
                  {type}
                </span>
              )}
              {status && (
                <span className="px-3 py-1 bg-[#1A1A1A] text-foreground text-sm rounded-sm capitalize">
                  {status.toLowerCase()}
                </span>
              )}
              {year && (
                <span className="px-3 py-1 bg-[#1A1A1A] text-foreground text-sm rounded-sm">
                  {year}
                </span>
              )}
            </div>

            {/* Title */}
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-4">
              {title}
            </h1>

            {/* Description/Overview */}
            {description ? (
              <p className="text-muted text-lg mb-6 line-clamp-3">
                {description}
              </p>
            ) : (
              <p className="text-muted text-lg mb-6">
                {type && `A ${type.toLowerCase()}`}
                {type && status && ` that is currently ${status.toLowerCase()}`}
                {(!type || !status) && "Explore this trending series"}
                {type || status ? "." : ""} Join thousands of readers enjoying this {type ? type.toLowerCase() : "series"} on RYNX.
              </p>
            )}

            {/* CTA Button */}
            <Link
              href={`/series/${id}`}
              className="inline-flex items-center gap-2 px-8 py-3 bg-[#E91E63] hover:bg-[#D81B60] text-white font-medium rounded-sm transition-colors"
            >
              Read Now →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
