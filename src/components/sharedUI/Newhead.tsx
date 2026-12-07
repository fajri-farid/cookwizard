// biome-ignore-all lint/performance/noImgElement: Preserve the original asset sizing and rendering.
import Link from "next/link";
import { getSession } from "@/lib/supabase/server";
import HeaderStyle from "@/styles/compStyles/header.module.css";
import { LogoutButton } from "../logout";
import { MobileNav } from "./MobileNav";

export const Newhead = async () => {
  const isLoggedIn = Boolean(await getSession());

  return (
    <header className="relative z-40 bg-cw-background">
      <div className="flex min-h-[72px] items-center justify-between px-4 py-2 sm:px-8 lg:h-[80px] lg:items-start lg:px-10 lg:py-0 scbreakpoint:mx-40 scbreakpoint:px-0">
        <Link href="/" className="shrink-0">
          <div className="flex items-center space-x-3 sm:space-x-5 lg:mt-2 lg:items-start">
            <div>
              <img src="/cw_logo.png" alt="CookWizard" className="w-[32px] lg:w-[40px]" />
            </div>
            <div className="font-cookWiz text-4xl leading-none text-cw-primary sm:text-6xl scbreakpoint:text-7xl">
              Cook<span className="font-cookWiz text-cw-secondary">Wizard.</span>
            </div>
          </div>
        </Link>

        <nav
          aria-label="Navigasi utama"
          className="mt-1 hidden items-center space-x-6 lg:flex xl:space-x-10"
        >
          {isLoggedIn ? (
            <div className="space-x-6 xl:space-x-10">
              <Link href="/generate-resep" className={HeaderStyle.submenu}>
                Generate Resep
              </Link>
              <Link href="/profile" className={HeaderStyle.submenu}>
                Profile
              </Link>
              <LogoutButton />
            </div>
          ) : (
            <div className="space-x-6 xl:space-x-10">
              <Link href="/login" className={HeaderStyle.submenu}>
                Login
              </Link>
            </div>
          )}
        </nav>

        <MobileNav isLoggedIn={isLoggedIn} logoutButton={<LogoutButton mobile />} />
      </div>
    </header>
  );
};
