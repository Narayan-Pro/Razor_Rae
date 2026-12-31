// Writes every spoken line to a file for record.py: node art/voices/list.mjs lines.json
// For the quick games: node art/voices/list.mjs wall.json wall
import { readFileSync, writeFileSync } from "node:fs";
import { createServer } from "vite";
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
if (process.argv[3] === "wall") {
  const { allLines } = await server.ssrLoadModule("/src/wall/lines.ts");
  const lines = Object.entries(allLines()).map(([id, text]) => [id, { who: "commentator", text }]);
  writeFileSync(process.argv[2], JSON.stringify({ wall: Object.fromEntries(lines) }));
} else {
  const { packs } = await server.ssrLoadModule("/src/games/museum/lines.ts");
  writeFileSync(process.argv[2], JSON.stringify(packs(JSON.parse(readFileSync("src/games/quiz/questions.json", "utf8")))));
}
await server.close();
