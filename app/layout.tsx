import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Adoro Multimedia",
  description:
    "Adoro Institute & College of Multimedia — 3D Animation, VFX, UI/UX, Graphic Design & Full-Stack courses.",
};

/** Root layout required by the App Router. Mirrored pages are served as full HTML documents via route handlers. */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN">
      <body>{children}</body>
    </html>
  );
}
