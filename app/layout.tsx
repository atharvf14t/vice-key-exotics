import type { Metadata, Viewport } from "next";
import { Bodoni_Moda, Inter_Tight, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const bodoni = Bodoni_Moda({
  subsets: ["latin"],
  weight: "500",
  style: ["normal", "italic"],
  variable: "--font-bodoni",
});
const inter = Inter_Tight({ subsets: ["latin"], variable: "--font-inter" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains" });

const title = "Vice Key Exotics | Pick a key. Miami's waiting.";
const description =
  "Lamborghini, Ferrari, Rolls-Royce and McLaren rentals in Miami, delivered to your hotel. Scroll each car from the key to the cabin and book it in 30 seconds.";

export const metadata: Metadata = {
  title,
  description,
  robots: { index: false, follow: false },
  openGraph: { title, description, images: ["/img/og.jpg"] },
  twitter: { card: "summary_large_image", title, description, images: ["/img/og.jpg"] },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#060508",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${bodoni.variable} ${inter.variable} ${jetbrains.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
