"use client";

import Link from "next/link";
import { useEffect, useId, useState, type ReactNode } from "react";
import HeaderStyle from "@/styles/compStyles/header.module.css";

export function MobileNav({
  isLoggedIn,
  logoutButton,
}: {
  isLoggedIn: boolean;
  logoutButton?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={open ? "Tutup menu navigasi" : "Buka menu navigasi"}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-cw-primary/50 text-cw-secondary transition-colors hover:bg-cw-primary/20"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-6 w-6"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {open ? (
            <>
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </>
          ) : (
            <>
              <path d="M4 6h16" />
              <path d="M4 12h16" />
              <path d="M4 18h16" />
            </>
          )}
        </svg>
      </button>

      {open && (
        <nav
          id={menuId}
          aria-label="Navigasi seluler"
          className="absolute inset-x-0 top-full z-50 border-t border-cw-primary/40 bg-cw-background px-4 py-4 shadow-lg"
        >
          <div className="mx-auto flex max-w-[1300px] flex-col gap-3">
            {isLoggedIn ? (
              <>
                <Link
                  href="/generate-resep"
                  onClick={() => setOpen(false)}
                  className={HeaderStyle.mobileSubmenu}
                >
                  Generate Resep
                </Link>
                <Link
                  href="/my-recipe"
                  onClick={() => setOpen(false)}
                  className={HeaderStyle.mobileSubmenu}
                >
                  My Recipe
                </Link>
                <Link
                  href="/profile"
                  onClick={() => setOpen(false)}
                  className={HeaderStyle.mobileSubmenu}
                >
                  Profile
                </Link>
                <div className="pt-1">{logoutButton}</div>
              </>
            ) : (
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className={HeaderStyle.mobileSubmenu}
              >
                Login
              </Link>
            )}
          </div>
        </nav>
      )}
    </div>
  );
}
