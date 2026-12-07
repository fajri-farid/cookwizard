import type { ReactNode } from "react";
import localFont from "next/font/local";
import { Toaster } from "react-hot-toast";
import "@/styles/globals.css";

const inter = localFont({
  src: "../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  weight: "100 900",
  display: "swap",
});

export const metadata = {
  title: "CookWizard",
  description:
    "A website that helps users create recipes from available ingredients by providing prompts for AI-generated suggestions",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
