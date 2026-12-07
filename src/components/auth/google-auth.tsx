// biome-ignore-all lint/performance/noImgElement: Preserve the original asset sizing and rendering.
import Link from "next/link";
import { signInWithGoogle } from "@/app/actions/auth";
import { Footer } from "@/components/sharedUI/Footer";
import { Newhead } from "@/components/sharedUI/Newhead";
import { getSupabaseEnv } from "@/lib/env";
import authStyle from "@/styles/compStyles/auth.module.css";

export function GoogleAuth({
  register = false,
  next,
  error,
}: {
  register?: boolean;
  next: string;
  error?: string | string[];
}) {
  const configured = Boolean(getSupabaseEnv());
  return (
    <main>
      <div className="flex justify-center items-center min-h-screen scbreakpoint:hidden">
        <div>sorry, mobile version is under development??</div>
      </div>
      <div className="hidden scbreakpoint:block">
        <Newhead />
        <div className="w-fit flex space-x-32 space-y-[5vh]">
          <div>
            <img
              src={register ? "/auth/img_register.png" : "/auth/img_login.png"}
              alt=""
              className="w-[1300px]"
            />
          </div>
          <div className="w-[1000px] flex align-middle">
            <div className={register ? "w-fit m-auto" : "w-fit m-auto space-y-5"}>
              <div className={register ? "mb-5" : undefined}>
                <h1
                  className={
                    register
                      ? "font-poppins text-cw-background text-[40px]"
                      : "font-poppins text-cw-background text-[40px] -mt-10"
                  }
                >
                  {register ? "Register" : "Login"}
                </h1>
                {register && (
                  <div className="font-poppins text-cw-background text-[20px] mt-2">
                    Create an account for CookWizard.
                  </div>
                )}
              </div>
              {(!configured || error) && (
                <p role="alert" className="font-poppins text-cw-background">
                  {configured
                    ? "Login Google belum berhasil. Coba lagi."
                    : "Login belum tersedia. Coba lagi nanti."}
                </p>
              )}
              <form action={signInWithGoogle} className="m-auto">
                <input type="hidden" name="next" value={next} />
                <button type="submit" className={authStyle.buttonStyle} disabled={!configured}>
                  Lanjutkan dengan Google
                </button>
              </form>
              <div className={register ? "mt-5" : undefined}>
                <div className="font-poppins text-[1rem]">
                  {register ? "Have an account ?" : "Don't have an account ?"}{" "}
                  <Link href={register ? "/login" : "/register"} className="link">
                    {register ? "Login" : "Register"}
                  </Link>
                </div>
                <div className="w-fit m-auto mt-10 font-poppins text-[16px]">
                  <Link href="/" className="link">
                    Back to Home
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
        <Footer />
      </div>
    </main>
  );
}
