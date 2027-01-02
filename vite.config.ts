import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

/** The address of each game. Change these when they move. */
const STORY = "https://the-stolen-trophy.pages.dev/";
const QUICK = "https://tea-break-cricket.pages.dev/";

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
        "og:image": story ? `${STORY}share.jpg` : `${QUICK}share-quick.jpg`,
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

/** Tells search engines what the quick games are, and which address is the real one. */
function findable(): Plugin {
  return {
    name: "findable",
    transformIndexHtml(html) {
      const about = {
        "@context": "https://schema.org",
        "@type": ["VideoGame", "WebApplication"],
        name: "Tea Break Cricket",
        url: QUICK,
        description: html.match(/name="description" content="(.*?)"/)![1],
        image: `${QUICK}share-quick.jpg`,
        genre: ["Sports", "Trivia"],
        applicationCategory: "GameApplication",
        operatingSystem: "Any",
        gamePlatform: "Web browser",
        playMode: "SinglePlayer",
        inLanguage: "en",
        offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
      };
      return [
        { tag: "link", attrs: { rel: "canonical", href: QUICK } },
        { tag: "script", attrs: { type: "application/ld+json" }, children: JSON.stringify(about) },
      ];
    },
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "robots.txt", source: `User-agent: *\nAllow: /\n\nSitemap: ${QUICK}sitemap.xml\n` });
      this.emitFile({ type: "asset", fileName: "sitemap.xml", source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${QUICK}</loc></url>\n</urlset>\n` });
    },
  };
}

/** The quick games used to live beside the story. Their old addresses there lead to the new one. */
function movedPages(): Plugin {
  return {
    name: "moved-pages",
    generateBundle() {
      for (const old of ["quick", "arrange-in-order", "higher-or-lower", "one-minute-quiz", "name-them-all", "top-5"]) {
        const to = old === "quick" ? QUICK : `${QUICK}#${old.replace("one-minute-quiz", "ten-balls")}`;
        this.emitFile({
          type: "asset",
          fileName: `${old}/index.html`,
          source: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Tea Break Cricket has moved</title>
    <meta http-equiv="refresh" content="0; url=${to}" />
  </head>
  <body><p>Tea Break Cricket has moved. <a href="${to}">Play it here</a>.</p></body>
</html>
`,
        });
      }
    },
  };
}

// "npm run build" makes the story, in dist/. "npm run build:quick" makes the quick games, in dist-quick/.
// "npm run dev" has both, with the quick games at quick/. The relative base keeps each working wherever it is put.
export default defineConfig(({ mode, command }) => {
  const alone = mode === "quick";
  const trying = command === "serve";
  return {
    root: alone ? "quick" : ".",
    base: "./",
    publicDir: alone ? "../public" : "public",
    plugins: [react(), sharePreview(), alone ? findable() : movedPages()],
    // Where each game links to the other.
    define: { __STORY_URL__: JSON.stringify(trying ? "../" : STORY), __QUICK_URL__: JSON.stringify(trying ? "./quick/" : QUICK) },
    build: {
      outDir: alone ? "../dist-quick" : "dist",
      emptyOutDir: true,
      rollupOptions: { input: alone ? "quick/index.html" : ["index.html", "museum/index.html"] },
    },
  };
});
