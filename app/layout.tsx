import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FrameForge — AI Filmmaker Studio",
  description: "Plan cinematic videos with a structured storyboard workspace. Draft scenes, save projects and export production briefs.",
  applicationName: "FrameForge",
  robots: { index: true, follow: true }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
