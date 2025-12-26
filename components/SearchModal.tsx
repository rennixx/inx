"use client";

import { useState, useEffect, useRef } from "react";
import { X } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";

interface SearchResult {
  id: string;
  title: string;
  coverImage: string;
  type: string;
  status: string;
}

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SearchModal({ isOpen, onClose }: SearchModalProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  // Focus input when modal opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  // Reset state when modal closes
  useEffect(() => {
    if (!isOpen) {
      setQuery("");
      setResults([]);
    }
  }, [isOpen]);

  // Close on escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [onClose]);

  // Search function
  useEffect(() => {
    const searchTimeout = setTimeout(async () => {
      if (query.trim().length < 2) {
        setResults([]);
        return;
      }

      setLoading(true);
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/search?q=${encodeURIComponent(query)}`);
        const data = await response.json();
        setResults(data.results || []);
      } catch (error) {
        console.error("Search failed:", error);
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(searchTimeout);
  }, [query]);

  // Highlight matching text
  const highlightMatch = (text: string, query: string) => {
    if (!query.trim()) return text;

    const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
    const parts = text.split(regex);

    return parts.map((part, i) =>
      regex.test(part) ? (
        <span key={i} className="text-[#E91E63]">
          {part}
        </span>
      ) : (
        part
      )
    );
  };

  const handleResultClick = (id: string) => {
    onClose();
    router.push(`/series/${id}`);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black flex flex-col"
      onClick={onClose}
    >
      {/* Search Header */}
      <div className="border-b border-[#1A1A1A]" onClick={(e) => e.stopPropagation()}>
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center gap-4">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search titles..."
            className="flex-1 bg-transparent text-foreground text-xl placeholder-muted outline-none focus:ring-0"
            onClick={(e) => e.stopPropagation()}
          />
          <button
            onClick={onClose}
            className="p-2 text-muted hover:text-foreground transition-colors rounded-sm focus:outline-none focus:ring-2 focus:ring-[#E91E63]"
            aria-label="Close search"
          >
            <X size={24} strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Search Results */}
      <div
        className="flex-1 overflow-y-auto px-4 py-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="max-w-3xl mx-auto">
          {query.trim().length < 2 ? (
            <p className="text-muted text-center mt-12">
              Type at least 2 characters to search...
            </p>
          ) : loading ? (
            <p className="text-muted text-center mt-12">Searching...</p>
          ) : results.length === 0 ? (
            <p className="text-muted text-center mt-12">No results found</p>
          ) : (
            <div className="space-y-4">
              {results.map((result) => (
                <button
                  key={result.id}
                  onClick={() => handleResultClick(result.id)}
                  className="w-full flex gap-4 p-3 rounded-sm bg-[#1A1A1A] hover:bg-[#252525] transition-colors text-left focus:outline-none focus:ring-2 focus:ring-[#E91E63]"
                >
                  {/* Cover Image */}
                  <div className="relative w-16 h-20 flex-shrink-0 rounded-sm overflow-hidden bg-[#0A0A0A]">
                    <Image
                      src={`${process.env.NEXT_PUBLIC_API_URL}/api/proxy?url=${encodeURIComponent(result.coverImage)}`}
                      alt={result.title}
                      fill
                      sizes="64px"
                      className="object-cover"
                      unoptimized
                    />
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <h3 className="text-foreground font-semibold mb-1 truncate">
                      {highlightMatch(result.title, query)}
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-muted">
                      <span className="uppercase">{result.type}</span>
                      <span>•</span>
                      <span className="capitalize">{result.status.toLowerCase()}</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
