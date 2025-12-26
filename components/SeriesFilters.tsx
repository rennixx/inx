"use client";

import { Filter, X } from "lucide-react";
import { useState } from "react";

export type SeriesType = "ALL" | "MANGA" | "MANHWA" | "MANHUA";
export type SeriesStatus = "ALL" | "ONGOING" | "COMPLETED" | "HIATUS" | "CANCELLED";

interface SeriesFiltersProps {
  selectedType: SeriesType;
  selectedStatus: SeriesStatus;
  selectedYear: number | null;
  onTypeChange: (type: SeriesType) => void;
  onStatusChange: (status: SeriesStatus) => void;
  onYearChange: (year: number | null) => void;
  onClearFilters: () => void;
  totalCount?: number;
}

const typeLabels: Record<SeriesType, string> = {
  ALL: "All Types",
  MANGA: "Manga",
  MANHWA: "Manhwa",
  MANHUA: "Manhua",
};

const statusLabels: Record<SeriesStatus, string> = {
  ALL: "All Status",
  ONGOING: "Ongoing",
  COMPLETED: "Completed",
  HIATUS: "Hiatus",
  CANCELLED: "Cancelled",
};

// Generate year options from current year back to 1990
const currentYear = new Date().getFullYear();
const yearOptions = Array.from({ length: currentYear - 1989 }, (_, i) => currentYear - i);

export default function SeriesFilters({
  selectedType,
  selectedStatus,
  selectedYear,
  onTypeChange,
  onStatusChange,
  onYearChange,
  onClearFilters,
  totalCount,
}: SeriesFiltersProps) {
  const [yearInput, setYearInput] = useState(selectedYear?.toString() || "");

  const hasActiveFilters = selectedType !== "ALL" || selectedStatus !== "ALL" || selectedYear !== null;

  const handleYearSubmit = () => {
    const year = parseInt(yearInput);
    if (year && year >= 1990 && year <= currentYear) {
      onYearChange(year);
    } else if (yearInput === "") {
      onYearChange(null);
    }
  };

  const clearYear = () => {
    setYearInput("");
    onYearChange(null);
  };

  return (
    <div className="bg-[#0A0A0A] rounded-sm p-4 mb-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Filter size={18} className="text-[#E91E63]" />
          <h3 className="font-medium text-foreground">Filters</h3>
        </div>
        {hasActiveFilters && (
          <button
            onClick={onClearFilters}
            className="flex items-center gap-1 text-sm text-muted hover:text-foreground transition-colors"
          >
            <X size={16} />
            Clear All
          </button>
        )}
      </div>

      <div className="flex flex-col gap-4">
        {/* Type Filter */}
        <div>
          <label className="text-xs text-muted uppercase tracking-wider mb-2 block">
            Type
          </label>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(typeLabels) as SeriesType[]).map((type) => (
              <button
                key={type}
                onClick={() => onTypeChange(type)}
                className={`px-4 py-2 text-sm rounded-sm transition-colors ${
                  selectedType === type
                    ? "bg-[#E91E63] text-white"
                    : "bg-[#1A1A1A] text-muted hover:text-foreground hover:bg-[#252525]"
                }`}
              >
                {typeLabels[type]}
              </button>
            ))}
          </div>
        </div>

        {/* Status Filter */}
        <div>
          <label className="text-xs text-muted uppercase tracking-wider mb-2 block">
            Status
          </label>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(statusLabels) as SeriesStatus[]).map((status) => (
              <button
                key={status}
                onClick={() => onStatusChange(status)}
                className={`px-4 py-2 text-sm rounded-sm transition-colors ${
                  selectedStatus === status
                    ? "bg-[#E91E63] text-white"
                    : "bg-[#1A1A1A] text-muted hover:text-foreground hover:bg-[#252525]"
                }`}
              >
                {statusLabels[status]}
              </button>
            ))}
          </div>
        </div>

        {/* Year Filter */}
        <div>
          <label className="text-xs text-muted uppercase tracking-wider mb-2 block">
            Year
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 flex-1 min-w-[200px]">
              <input
                type="number"
                min="1990"
                max={currentYear}
                placeholder="Enter year (1990-{currentYear})"
                value={yearInput}
                onChange={(e) => setYearInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleYearSubmit();
                  }
                }}
                className="flex-1 px-3 py-2 bg-[#1A1A1A] text-foreground rounded-sm border border-[#252525] focus:outline-none focus:border-[#E91E63] text-sm"
              />
              {selectedYear && (
                <button
                  onClick={clearYear}
                  className="px-3 py-2 bg-[#1A1A1A] hover:bg-[#252525] text-muted rounded-sm transition-colors"
                  title="Clear year"
                >
                  <X size={14} />
                </button>
              )}
              <button
                onClick={handleYearSubmit}
                className="px-4 py-2 bg-[#E91E63] hover:bg-[#D81B60] text-white text-sm rounded-sm transition-colors"
              >
                Apply
              </button>
            </div>
            {selectedYear && (
              <span className="text-sm text-[#E91E63] font-medium">
                {selectedYear}
              </span>
            )}
          </div>
          {/* Quick year presets */}
          <div className="flex flex-wrap gap-2 mt-2">
            <button
              onClick={() => {
                setYearInput(currentYear.toString());
                onYearChange(currentYear);
              }}
              className={`px-3 py-1 text-xs rounded-sm transition-colors ${
                selectedYear === currentYear
                  ? "bg-[#E91E63] text-white"
                  : "bg-[#1A1A1A] text-muted hover:text-foreground hover:bg-[#252525]"
              }`}
            >
              {currentYear}
            </button>
            <button
              onClick={() => {
                setYearInput((currentYear - 1).toString());
                onYearChange(currentYear - 1);
              }}
              className={`px-3 py-1 text-xs rounded-sm transition-colors ${
                selectedYear === currentYear - 1
                  ? "bg-[#E91E63] text-white"
                  : "bg-[#1A1A1A] text-muted hover:text-foreground hover:bg-[#252525]"
              }`}
            >
              {currentYear - 1}
            </button>
            <button
              onClick={() => {
                setYearInput((currentYear - 2).toString());
                onYearChange(currentYear - 2);
              }}
              className={`px-3 py-1 text-xs rounded-sm transition-colors ${
                selectedYear === currentYear - 2
                  ? "bg-[#E91E63] text-white"
                  : "bg-[#1A1A1A] text-muted hover:text-foreground hover:bg-[#252525]"
              }`}
            >
              {currentYear - 2}
            </button>
          </div>
        </div>
      </div>

      {/* Active Filters Summary */}
      {hasActiveFilters && (
        <div className="mt-4 pt-4 border-t border-[#1A1A1A]">
          <div className="flex items-center gap-2 text-sm flex-wrap">
            <span className="text-muted">Active filters:</span>
            {selectedType !== "ALL" && (
              <span className="px-2 py-1 bg-[#E91E63]/20 text-[#E91E63] rounded-sm">
                {typeLabels[selectedType]}
              </span>
            )}
            {selectedStatus !== "ALL" && (
              <span className="px-2 py-1 bg-[#E91E63]/20 text-[#E91E63] rounded-sm">
                {statusLabels[selectedStatus]}
              </span>
            )}
            {selectedYear !== null && (
              <span className="px-2 py-1 bg-[#E91E63]/20 text-[#E91E63] rounded-sm">
                {selectedYear}
              </span>
            )}
            {totalCount !== undefined && (
              <span className="text-muted ml-auto">
                {totalCount.toLocaleString()} results
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
