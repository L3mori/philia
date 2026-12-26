import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Source_Sans_3 } from "next/font/google";
import { GoogleProvider } from "@/context/GoogleContext";
import { PhiliaProvider } from "@/context/PhiliaContext";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { withBasePath } from "@/lib/base-path";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-source",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : process.env.GITHUB_PAGES === "true"
        ? "https://l3mori.github.io/philia/"
        : "http://localhost:3000",
  ),
  title: "Philia",
  description:
    "Compagnon de pensée et de quotidien — un cadeau philosophique pour organiser ses journées, ses études et ses soirées.",
  applicationName: "Philia",
  appleWebApp: {
    capable: true,
    title: "Philia",
    statusBarStyle: "black-translucent",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: withBasePath("/favicon-32.png"), sizes: "32x32", type: "image/png" },
      { url: withBasePath("/icons/icon-192.png"), sizes: "192x192", type: "image/png" },
      { url: withBasePath("/icon.svg"), type: "image/svg+xml" },
    ],
    apple: [{ url: withBasePath("/apple-touch-icon.png"), sizes: "180x180" }],
  },
  other: {
    "apple-mobile-web-app-capable": "yes",
    "apple-mobile-web-app-title": "Philia",
    "apple-mobile-web-app-status-bar-style": "black-translucent",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F4EBDD" },
    { media: "(prefers-color-scheme: dark)", color: "#1B1916" },
  ],
};

const themeBoot = `
try {
  var raw = localStorage.getItem('philia-v1');
  var data = raw ? JSON.parse(raw) : {};
  var theme = data.theme || 'system';
  var dark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.documentElement.lang = data.lang || 'fr';
} catch (e) {
  document.documentElement.dataset.theme = 'light';
  document.documentElement.lang = 'fr';
}
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${cormorant.variable} ${sourceSans.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
        <link rel="apple-touch-icon" href={withBasePath("/apple-touch-icon.png")} />
        <meta property="og:title" content="Philia" />
        <meta property="og:image" content="https://l3mori.github.io/philia/og.jpg" />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
      </head>
      <body className="min-h-full">
        <PhiliaProvider>
          <GoogleProvider>
            <ServiceWorkerRegister />
            {children}
          </GoogleProvider>
        </PhiliaProvider>
      </body>
    </html>
  );
}
