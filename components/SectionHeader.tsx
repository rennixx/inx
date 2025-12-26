import Link from "next/link";

interface SectionHeaderProps {
  title: string;
  icon?: React.ReactNode;
  viewAllLink?: string;
}

export default function SectionHeader({ title, icon, viewAllLink }: SectionHeaderProps) {
  return (
    <div className="flex items-center justify-between mb-4">
      <div className="flex items-center gap-2">
        {icon && <span className="text-[#E91E63]">{icon}</span>}
        <h2 className="text-xl font-bold text-foreground">{title}</h2>
      </div>
      {viewAllLink && (
        <Link
          href={viewAllLink}
          className="text-sm text-muted hover:text-[#E91E63] transition-colors"
        >
          View All →
        </Link>
      )}
    </div>
  );
}
