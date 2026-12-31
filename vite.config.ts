import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

/** The address of each game. Change these when they move. */
const STORY = "https://narayan-pro.github.io/Razor_Rae/";
const QUICK = `${STORY}quick/`;
/** Where the quick games' preview picture is: beside the story's for now, and at QUICK once they have an address of their own. */
const QUICK_PICTURES = STORY;

/** Tells chats and social sites which picture and words to show beside a link. They need full addresses. */
function sharePreview(): Plugin {
  return {
    name: "share-preview",
    transformIndexHtml(html, { path }) {
      const name = html.match(/<title>(.*?)<\/title>/)![1]!;
      const story = !name.includes("Tea Break Cricket");
      const title = story ? "The Stolen Trophy: a cricket mystery" : name;
      const description = story
        ? "The final is tomorrow, and somebody has taken the cup. Catch the thief with what you know about cricket."
        : html.match(/name="description" content="(.*?)"/)![1];
      const tags = {
        "og:type": "website",
        "og:site_name": story ? "Razor Rae" : "Tea Break Cricket",
        "og:url": story ? STORY + (path.includes("museum/") ? "museum/" : "") : QUICK,
        "og:title": title,
        "og:description": description,
        "og:image": story ? `${STORY}share.jpg` : `${QUICK_PICTURES}share-quick.jpg`,
        "og:image:width": "1200",
        "og:image:height": "630",
        "og:image:alt": story ? "Rae, a cricketer in whites, beside the empty stand where the cup should be" : "A street wall with the name of the game chalked on it, and a bat leaning beside it",
      };
      return [
        ...Object.entries(tags).map(([property, content]) => ({ tag: "meta", attrs: { property, content } })),
        { tag: "meta", attrs: { name: "twitter:card", content: "summary_large_image" } },
      ];
    },
  };
}

// "npm run build" makes the whole site, with the quick games in its quick/ folder.
// "npm run build:quick" makes the quick games alone, in dist-quick/, for an address of their own.
// The relative base keeps both working wherever they are put.
export default defineConfig(({ mode }) => {
  const alone = mode === "quick";
  return {
    root: alone ? "quick" : ".",
    base: "./",
    publicDir: alone ? "../public" : "public",
    plugins: [react(), sharePreview()],
    // Where each game links to the other.
    define: { __STORY_URL__: JSON.stringify(alone ? STORY : "../"), __QUICK_URL__: JSON.stringify("./quick/") },
    build: {
      outDir: alone ? "../dist-quick" : "dist",
      emptyOutDir: true,
      rollupOptions: {
        input: alone
          ? "quick/index.html"
          : ["index.html", "museum/index.html", "quick/index.html", "one-minute-quiz/index.html", "name-them-all/index.html", "top-5/index.html", "arrange-in-order/index.html", "higher-or-lower/index.html"],
      },
    },
  };
});
