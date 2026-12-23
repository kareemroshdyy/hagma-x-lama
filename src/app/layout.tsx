import type { Metadata, Viewport } from "next";
import { Poppins, Alexandria } from "next/font/google";
import "./globals.css";

// Poppins for English and all numbers (Black 900 for scores, Bold 700, Reg 400).
const poppins = Poppins({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "900"],
});

// Alexandria for Arabic, at equal weights.
const alexandria = Alexandria({
  variable: "--font-ar",
  subsets: ["arabic", "latin"],
  weight: ["400", "700", "900"],
});

export const metadata: Metadata = {
  title: "Hagma x Lama — Live football",
  description:
    "Live scores, tables, player stats and news for the Hagma x Lama tournament.",
  applicationName: "Hagma x Lama",
  appleWebApp: {
    capable: true,
    title: "Hagma x Lama",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  themeColor: "#062d44",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      dir="ltr"
      data-theme="dark"
      className={`${poppins.variable} ${alexandria.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-bg text-text">
        {children}
      </body>
    </html>
  );
}
