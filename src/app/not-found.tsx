import Link from "next/link";
import { Footer } from "@/components/sharedUI/Footer";
import { Newhead } from "@/components/sharedUI/Newhead";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col justify-between">
      <Newhead />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <p className="font-cookWiz text-6xl leading-none text-cw-primary sm:text-7xl">404</p>
        <h1 className="mt-2 font-poppins text-2xl font-bold text-cw-background sm:text-3xl">
          Halaman Tidak Ditemukan
        </h1>
        <p className="mt-3 font-poppins text-base text-cw-primary sm:text-lg">
          Halaman yang kamu cari mungkin sudah dipindahkan atau tidak tersedia.
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex h-12 items-center justify-center rounded-md border-2 border-cw-background bg-cw-background px-6 font-poppins text-base font-medium text-white transition-colors hover:bg-cw-primary hover:border-cw-primary"
        >
          Kembali ke Beranda
        </Link>
      </main>
      <Footer />
    </div>
  );
}
