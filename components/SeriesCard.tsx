import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";

interface SeriesCardProps {
  id: string;
  title: string;
  coverUrl: string;
  type?: string;
  status?: string;
  year?: number;
}

export default function SeriesCard({ id, title, coverUrl, type, status, year }: SeriesCardProps) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const router = useRouter();

  // Construct proxied image URL
  const proxyUrl = `${process.env.NEXT_PUBLIC_API_URL}/api/proxy?url=${encodeURIComponent(coverUrl)}`;

  const handleClick = () => {
    router.push(`/series/${id}`);
  };

  return (
    <div
      className="group relative cursor-pointer"
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleClick();
        }
      }}
    >
      {/* Cover Image Container - 3:4 Aspect Ratio */}
      <div className="relative aspect-[3/4] overflow-hidden rounded-sm bg-[#1A1A1A] border border-[#1A1A1A] transition-all duration-300 group-hover:border-[#E91E63]">
        {/* Skeleton Loader */}
        {!imageLoaded && (
          <div className="absolute inset-0 bg-[#1A1A1A] animate-pulse" />
        )}

        <Image
          src={proxyUrl}
          alt={title}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 16vw"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
          onLoad={() => setImageLoaded(true)}
          unoptimized
        />
      </div>

      {/* Card Info */}
      <div className="mt-2">
        <h3 className="text-[14px] font-semibold text-foreground leading-tight line-clamp-2">
          {title}
        </h3>
        <div className="flex items-center gap-2 mt-1 flex-wrap">
          {type && (
            <span className="text-[12px] text-muted uppercase tracking-wide">
              {type}
            </span>
          )}
          {type && status && <span className="text-[12px] text-muted">•</span>}
          {status && (
            <span className="text-[12px] text-muted capitalize">{status.toLowerCase()}</span>
          )}
          {(type || status) && year && <span className="text-[12px] text-muted">•</span>}
          {year && (
            <span className="text-[12px] text-muted">{year}</span>
          )}
        </div>
      </div>
    </div>
  );
}
