import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

const SITE = "https://narayan-pro.github.io/Razor_Rae/";

/** Tells chats and social sites which picture and words to show beside a link. They need full addresses. */
function sharePreview(): Plugin {
  return {
    name: "share-preview",
    transformIndexHtml(html, { path }) {
      const page = path.replace(/^\//, "").replace("index.html", "");
      const story = page === "" || page === "museum/";
      const title = story ? "The Stolen Trophy: a cricket mystery" : html.match(/<title>(.*?)<\/title>/)![1];
      const description = story
        ? "The final is tomorrow, and somebody has taken the cup. Catch the thief with what you know about cricket."
        : html.match(/name="description" content="(.*?)"/)![1];
      const tags = {
        "og:type": "website",
        "og:site_name": "Razor Rae",
        "og:url": SITE + page,
        "og:title": title,
        "og:description": description,
        "og:image": `${SITE}share.jpg`,
        "og:image:width": "1200",
        "og:image:height": "630",
        "og:image:alt": "Rae, a cricketer in whites, beside the empty stand where the cup should be",
      };
      return [
        ...Object.entries(tags).map(([property, content]) => ({ tag: "meta", attrs: { property, content } })),
        { tag: "meta", attrs: { name: "twitter:card", content: "summary_large_image" } },
      ];
    },
  };
}

// Every game is its own page, so each can have its own link and Google result.
// The relative base keeps the site working if the repository is renamed.
export default defineConfig({
  base: "./",
  plugins: [react(), sharePreview()],
  build: {
    rollupOptions: {
      input: ["index.html", "one-minute-quiz/index.html", "name-them-all/index.html", "top-5/index.html", "arrange-in-order/index.html", "higher-or-lower/index.html", "museum/index.html"],
    },
  },
});
