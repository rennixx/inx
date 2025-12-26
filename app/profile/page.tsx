"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { User, Bookmark, History, Settings, LogOut } from "lucide-react";
import Image from "next/image";

export default function ProfilePage() {
  const [bookmarksCount, setBookmarksCount] = useState(0);
  const [historyCount, setHistoryCount] = useState(0);

  useEffect(() => {
    // Count bookmarks and history
    const bookmarks = JSON.parse(localStorage.getItem("bookmarks") || "[]");
    const history = JSON.parse(localStorage.getItem("history") || "{}");

    setBookmarksCount(bookmarks.length);
    setHistoryCount(Object.keys(history).length);
  }, []);

  const menuItems = [
    {
      icon: <Bookmark size={20} />,
      label: "My Bookmarks",
      description: "Series you've saved for later",
      count: bookmarksCount,
      href: "/bookmarks",
      color: "text-[#E91E63]",
    },
    {
      icon: <History size={20} />,
      label: "Reading History",
      description: "Series you've recently read",
      count: historyCount,
      href: "/history",
      color: "text-blue-400",
    },
    {
      icon: <Settings size={20} />,
      label: "Settings",
      description: "Customize your experience",
      href: "#",
      color: "text-muted",
      disabled: true,
    },
  ];

  return (
    <div className="min-h-screen bg-background pt-24 px-4 pb-8">
      <div className="max-w-4xl mx-auto">
        {/* Profile Header */}
        <div className="bg-[#0A0A0A] rounded-sm p-8 mb-8">
          <div className="flex items-center gap-6">
            {/* Avatar */}
            <div className="relative w-24 h-24 bg-[#1A1A1A] rounded-full flex items-center justify-center">
              <User size={48} className="text-muted" />
            </div>

            {/* Info */}
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-foreground mb-1">Guest User</h1>
              <p className="text-muted">Welcome to RYNX</p>
            </div>

            {/* Stats */}
            <div className="flex gap-8 text-center">
              <div>
                <div className="text-2xl font-bold text-foreground">{historyCount}</div>
                <div className="text-sm text-muted">Read</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-foreground">{bookmarksCount}</div>
                <div className="text-sm text-muted">Bookmarked</div>
              </div>
            </div>
          </div>
        </div>

        {/* Menu Items */}
        <div className="space-y-3">
          {menuItems.map((item) => (
            <Link
              key={item.label}
              href={item.disabled ? "#" : item.href}
              className={`block bg-[#0A0A0A] hover:bg-[#1A1A1A] rounded-sm p-6 transition-colors ${
                item.disabled ? "opacity-50 cursor-not-allowed" : ""
              }`}
            >
              <div className="flex items-center gap-4">
                <div className={`${item.color}`}>
                  {item.icon}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-foreground">{item.label}</h3>
                    {item.count !== undefined && item.count > 0 && (
                      <span className="px-3 py-1 bg-[#1A1A1A] text-muted text-sm rounded-sm">
                        {item.count}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-muted mt-1">{item.description}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* Info Section */}
        <div className="mt-8 bg-[#0A0A0A] rounded-sm p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">About RYNX</h3>
          <p className="text-muted text-sm leading-relaxed">
            RYNX is your ultimate manga reading companion. Discover thousands of series across various genres,
            bookmark your favorites, and track your reading progress. Your data is stored locally on your device.
          </p>
          <div className="mt-4 pt-4 border-t border-[#1A1A1A]">
            <p className="text-xs text-muted">
              Version 1.0.0 • Data stored locally in your browser
            </p>
          </div>
        </div>

        {/* Logout Button (Clear All Data) */}
        <button
          onClick={() => {
            if (confirm("Are you sure you want to clear all local data? This will remove bookmarks and history.")) {
              localStorage.clear();
              window.location.href = "/";
            }
          }}
          className="mt-6 w-full flex items-center justify-center gap-2 px-6 py-3 bg-[#1A1A1A] hover:bg-red-900/30 text-muted hover:text-red-400 rounded-sm transition-colors"
        >
          <LogOut size={18} />
          Clear All Data
        </button>
      </div>
    </div>
  );
}
