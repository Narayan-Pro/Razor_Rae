// Makes the picture that chats and social sites show beside a link to the site: node art/share.cjs
const { chromium } = require("playwright");
const { readFileSync } = require("node:fs");
const root = `${__dirname}/..`;
const data = (file, type) => `url(data:${type};base64,${readFileSync(`${root}/${file}`).toString("base64")})`;
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(`<style>
    @font-face { font-family: Rokkitt; src: ${data("node_modules/@fontsource/rokkitt/files/rokkitt-latin-800-normal.woff2", "font/woff2")} }
    @font-face { font-family: Karla; src: ${data("node_modules/@fontsource/karla/files/karla-latin-700-normal.woff2", "font/woff2")} }
    body { margin: 0; width: 1200px; height: 630px; box-sizing: border-box; padding: 150px 60px;
      background: linear-gradient(90deg, rgb(6 16 14 / .92) 20%, transparent 60%), ${data("src/home/rae-wide.jpg", "image/jpeg")} -212px -152px / 1412px auto }
    h1 { margin: 0; font: 124px/.92 Rokkitt; color: #e9bd5c }
    p { margin: 26px 0 0; font: 34px/1.3 Karla; color: #f5ebd2 }
  </style><h1>The Stolen<br>Trophy</h1><p>Someone took the cup.<br>Can you catch the thief?</p>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${root}/public/share.jpg`, type: "jpeg", quality: 86 });
  await browser.close();
})();
