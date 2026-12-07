// biome-ignore-all lint/performance/noImgElement: Preserve the original asset sizing and rendering.
import Link from "next/link";
import { signInWithGoogle } from "@/app/actions/auth";
import { Footer } from "@/components/sharedUI/Footer";
import { Newhead } from "@/components/sharedUI/Newhead";
import { getSupabaseEnv } from "@/lib/env";
import authStyle from "@/styles/compStyles/auth.module.css";

export function GoogleAuth({ next, error }: { next: string; error?: string | string[] }) {
  const configured = Boolean(getSupabaseEnv());
  return (
    <main>
      <div className="flex justify-center items-center min-h-screen scbreakpoint:hidden">
        <div>sorry, mobile version is under development??</div>
      </div>
      <div className="hidden scbreakpoint:block">
        <div className="flex min-h-dvh flex-col">
          <Newhead />
          <div className={authStyle.layout}>
            <div className={authStyle.illustration}>
              <img src="/auth/img_login.png" alt="" />
            </div>
            <section className={authStyle.panel} aria-labelledby="login-title">
              <div className={authStyle.content}>
                <h1 id="login-title" className={authStyle.title}>
                  Masuk ke CookWizard
                </h1>
                <p className={authStyle.description}>
                  Buat resep dari bahan yang kamu punya dan simpan untuk nanti.
                </p>
                <form action={signInWithGoogle} className={authStyle.form}>
                  <input type="hidden" name="next" value={next} />
                  <button type="submit" className={authStyle.buttonStyle} disabled={!configured}>
                    <img src="/auth/google-g.svg" alt="" width={18} height={18} />
                    Lanjutkan dengan Google
                  </button>
                </form>
                {(!configured || error) && (
                  <p role="alert" className={authStyle.error}>
                    {configured
                      ? "Login Google belum berhasil. Coba lagi."
                      : "Login belum tersedia. Coba lagi nanti."}
                  </p>
                )}
                <Link href="/" className={authStyle.backLink}>
                  <span aria-hidden="true">←</span> Kembali ke beranda
                </Link>
              </div>
            </section>
          </div>
        </div>
        <footer>
          <Footer />
        </footer>
      </div>
    </main>
  );
}
