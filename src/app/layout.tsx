import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import localFont from "next/font/local";
import { Toaster } from "react-hot-toast";
import "@/styles/globals.css";

const inter = localFont({
  src: "../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  weight: "100 900",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "CookWizard",
    template: "%s | CookWizard",
  },
  description:
    "A website that helps users create recipes from available ingredients by providing prompts for AI-generated suggestions",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#261f1d",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body className={`${inter.className} min-h-dvh bg-white text-cw-background antialiased`}>
        {children}
        <Toaster
          toastOptions={{
            style: { maxWidth: "min(92vw, 28rem)" },
          }}
        />
      </body>
    </html>
  );
}
