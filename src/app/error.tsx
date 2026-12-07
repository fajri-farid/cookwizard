"use client";

import Link from "next/link";

export default function RouteError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
      <h1 className="font-poppins text-2xl font-bold text-cw-background sm:text-3xl">
        Terjadi Kesalahan
      </h1>
      <p className="mt-3 font-poppins text-base text-cw-primary sm:text-lg">
        Halaman belum bisa dimuat saat ini. Silakan coba lagi beberapa saat.
      </p>
      <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex h-12 items-center justify-center rounded-md border-2 border-cw-background bg-cw-background px-6 font-poppins text-base font-medium text-white transition-colors hover:bg-cw-primary hover:border-cw-primary"
        >
          Coba Lagi
        </button>
        <Link
          href="/"
          className="inline-flex h-12 items-center justify-center rounded-md border-2 border-cw-primary px-6 font-poppins text-base font-medium text-cw-background transition-colors hover:bg-cw-secondary"
        >
          Kembali ke Beranda
        </Link>
      </div>
    </main>
  );
}
