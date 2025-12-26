import { ChevronUp, ChevronDown } from "lucide-react";

interface PullIndicatorProps {
  direction: 'up' | 'down';
  progress: number; // 0-1
  chapterNumber?: number;
}

export default function PullIndicator({
  direction,
  progress,
  chapterNumber,
}: PullIndicatorProps) {
  if (progress < 0.1) return null;

  const isTop = direction === 'down';
  const Icon = isTop ? ChevronUp : ChevronDown;

  return (
    <div
      className={`fixed left-0 right-0 z-50 flex items-center justify-center pointer-events-none ${
        isTop ? 'top-0' : 'bottom-0'
      }`}
      style={{
        opacity: Math.min(progress * 1.5, 1),
      }}
    >
      <div
        className={`flex items-center gap-3 px-4 py-3 ${
          isTop ? 'mb-4' : 'mt-4'
        }`}
        style={{
          background: 'rgba(26, 26, 26, 0.9)',
          border: '1px solid rgba(233, 30, 99, 0.3)',
          borderRadius: '12px',
          backdropFilter: 'blur(10px)',
        }}
      >
        <Icon
          size={20}
          className="text-[#E91E63]"
          style={{
            transform: isTop ? 'rotate(180deg)' : 'none',
          }}
        />
        {chapterNumber !== undefined && (
          <span className="text-sm font-medium text-foreground">
            {isTop ? 'Previous' : 'Next'}: Ch. {chapterNumber}
          </span>
        )}
        <div className="w-16 h-1 bg-[#0A0A0A] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#E91E63] transition-all duration-75 ease-out"
            style={{ width: `${Math.min(progress * 100, 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
}
