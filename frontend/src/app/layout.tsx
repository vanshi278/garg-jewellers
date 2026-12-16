import type { Metadata } from "next";
// Self-hosted fonts (shipped in the bundle) — no Google Fonts fetch at build
// time, so production builds never depend on fonts.googleapis.com being
// reachable. The family names map to CSS vars in globals.css.
import "@fontsource-variable/fraunces";
import "@fontsource-variable/fraunces/wght-italic.css"; // true italic for the hero <em>
import "@fontsource-variable/work-sans";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { CartProvider } from "@/lib/cart-context";
import { ConfigProvider } from "@/lib/config-context";
import AnnouncementBar from "@/components/AnnouncementBar";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Garg Jewellers · 925 Sterling Silver, Jhansi",
  description:
    "Handpicked 925 sterling silver jewellery from Garg Jewellers, Jhansi. Rings, earrings, necklaces and more — try on before you buy.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-dvh bg-bg text-ink antialiased">
        <ConfigProvider>
          <AuthProvider>
            <CartProvider>
              <AnnouncementBar />
              <Header />
              {/* Bottom padding keeps content clear of the mobile bottom nav. */}
              <main className="pb-24 md:pb-0">
                {children}
                <Footer />
              </main>
              <BottomNav />
            </CartProvider>
          </AuthProvider>
        </ConfigProvider>
      </body>
    </html>
  );
}
