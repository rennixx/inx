"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";
import {
  Home,
  Library,
  Search,
  Menu,
  X,
  Bookmark,
  History,
  Layers,
  User,
} from "lucide-react";
import SearchModal from "./SearchModal";

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
}

const navItems: NavItem[] = [
  { label: "Home", href: "/", icon: <Home size={20} strokeWidth={1.5} /> },
  { label: "Discovery", href: "/discovery", icon: <Library size={20} strokeWidth={1.5} /> },
  { label: "Bookmarks", href: "/bookmarks", icon: <Bookmark size={20} strokeWidth={1.5} /> },
  { label: "History", href: "/history", icon: <History size={20} strokeWidth={1.5} /> },
  { label: "Genres", href: "/genres", icon: <Layers size={20} strokeWidth={1.5} /> },
];

const userItems: NavItem[] = [
  { label: "Profile", href: "/profile", icon: <User size={20} strokeWidth={1.5} /> },
];

export default function Navbar() {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [imageError, setImageError] = useState(false);
  const pathname = usePathname();

  // Close mobile menu when route changes
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  const isActive = (href: string) => {
    if (href === "/") {
      return pathname === "/";
    }
    return pathname.startsWith(href);
  };

  const NavLinks = ({ isMobile = false }: { isMobile?: boolean }) => (
    <>
      {navItems.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={`flex items-center gap-2 transition-all duration-300 rounded-sm px-3 py-2 ${
            isActive(item.href)
              ? "text-[#E91E63] bg-[#E91E63]/10"
              : "text-muted hover:text-foreground"
          } ${!isMobile ? "focus:outline-none focus:ring-2 focus:ring-[#E91E63]" : ""}`}
          onClick={() => isMobile && setIsMobileMenuOpen(false)}
        >
          {item.icon}
          <span className="text-sm font-medium">{item.label}</span>
        </Link>
      ))}
    </>
  );

  return (
    <>
      <nav className="h-16 bg-background border-b border-border fixed top-0 left-0 right-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-full flex items-center justify-between">
          {/* Logo */}
          <Link
            href="/"
            className="flex items-center group focus:outline-none focus:ring-2 focus:ring-[#E91E63] rounded-sm px-2 py-1 -ml-2"
          >
            {!imageError ? (
              <div className="relative w-10 h-10">
                <Image
                  src="/assets/logo.png"
                  alt="RYNX"
                  fill
                  className="object-contain"
                  priority
                  onError={() => setImageError(true)}
                />
              </div>
            ) : (
              <span className="text-2xl font-bold text-foreground">RYNX</span>
            )}
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center gap-2">
            <NavLinks />
          </div>

          {/* Right Section */}
          <div className="flex items-center gap-2">
            {/* Search Button */}
            <button
              onClick={() => setIsSearchOpen(true)}
              className="text-muted hover:text-foreground transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-[#E91E63] rounded-sm p-2"
              aria-label="Search"
            >
              <Search size={20} strokeWidth={1.5} />
            </button>

            {/* Profile Button - Desktop */}
            <Link
              href="/profile"
              className={`hidden md:flex items-center gap-2 transition-all duration-300 rounded-sm px-3 py-2 ${
                isActive("/profile")
                  ? "text-[#E91E63] bg-[#E91E63]/10"
                  : "text-muted hover:text-foreground"
              } focus:outline-none focus:ring-2 focus:ring-[#E91E63]`}
            >
              <User size={20} strokeWidth={1.5} />
              <span className="text-sm font-medium hidden xl:inline">Profile</span>
            </Link>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="lg:hidden text-muted hover:text-foreground transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-[#E91E63] rounded-sm p-2"
              aria-label="Toggle menu"
            >
              {isMobileMenuOpen ? <X size={24} strokeWidth={1.5} /> : <Menu size={24} strokeWidth={1.5} />}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div className="lg:hidden fixed top-16 left-0 right-0 bottom-0 bg-background z-40 overflow-y-auto">
          <div className="px-6 py-4 space-y-2">
            <div className="pb-4 border-b border-border">
              <p className="text-xs uppercase tracking-wider text-muted mb-3">Navigation</p>
              <div className="flex flex-col gap-1">
                <NavLinks isMobile />
              </div>
            </div>

            <div>
              <p className="text-xs uppercase tracking-wider text-muted mb-3">Account</p>
              <div className="flex flex-col gap-1">
                {userItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-3 transition-all duration-300 rounded-sm px-3 py-2 ${
                      isActive(item.href)
                        ? "text-[#E91E63] bg-[#E91E63]/10"
                        : "text-muted hover:text-foreground"
                    }`}
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    {item.icon}
                    <span className="text-sm font-medium">{item.label}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Overlay when mobile menu is open */}
      {isMobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-30"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      <SearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </>
  );
}
