// biome-ignore-all lint/performance/noImgElement: Preserve the original asset sizing and rendering.
import Link from "next/link";
import { getSession } from "@/lib/supabase/server";
//Style
import HeaderStyle from "@/styles/compStyles/header.module.css";
import { LogoutButton } from "../logout";

export const Newhead = async () => {
  const isLoggedIn = Boolean(await getSession());

  return (
    <div>
      <div className="h-[80px] bg-cw-background">
        <div className="flex justify-between mx-40">
          <Link href="/">
            <div className="flex space-x-5 mt-2">
              <div>
                <img src="/cw_logo.png" alt="" className="w-[40px]" />
              </div>{" "}
              <div className="text-cw-primary font-cookWiz text-7xl">
                Cook
                <span className="text-cw-secondary font-cookWiz">Wizard.</span>
              </div>
            </div>
          </Link>
          <div className="flex space-x-10 mt-1">
            {isLoggedIn ? (
              <div className="space-x-10">
                <Link href="/generate-resep" className={HeaderStyle.submenu}>
                  Generate Resep
                </Link>
                <Link href="/profile" className={HeaderStyle.submenu}>
                  Profile
                </Link>
                <LogoutButton />
              </div>
            ) : (
              <div className="space-x-10">
                <Link href="/login" className={HeaderStyle.submenu}>
                  Login
                </Link>
                <Link href="/register" className={HeaderStyle.submenu}>
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
