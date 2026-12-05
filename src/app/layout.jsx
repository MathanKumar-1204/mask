import "./globals.css";
import { pressStart, vt323, spaceMono } from "./fonts";
import { AppProvider } from "@/components/providers/AppProvider";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Starfield from "@/components/arcade/Starfield";

export const metadata = {
  title: { default: "Temple Rush — Arcade Maze Adventure", template: "%s · Temple Rush" },
  description: "Slide through ancient temple mazes, collect treasure, dodge traps and outrun the rising Surge. A free pixel-art browser arcade game.",
  applicationName: "Temple Rush",
};

export const viewport = {
  themeColor: "#080B12",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${pressStart.variable} ${vt323.variable} ${spaceMono.variable}`}>
      <body className="flex min-h-dvh flex-col antialiased">
        <AppProvider>
          <Starfield />
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
          <div className="crt-overlay" aria-hidden />
        </AppProvider>
      </body>
    </html>
  );
}
