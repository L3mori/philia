import type { MetadataRoute } from "next";
import { withBasePath } from "@/lib/base-path";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Philia",
    short_name: "Philia",
    description:
      "Je t'aide à réussir une journée productive : tâches, révisions et conseils simples.",
    start_url: withBasePath("/"),
    scope: withBasePath("/"),
    id: withBasePath("/"),
    display: "standalone",
    orientation: "portrait",
    background_color: "#F7F7F8",
    theme_color: "#F7F7F8",
    lang: "fr",
    icons: [
      {
        src: withBasePath("/icons/icon-192.png"),
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: withBasePath("/icons/icon-512.png"),
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: withBasePath("/icon.svg"),
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
