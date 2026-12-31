// Writes every spoken line to a file for record.py: node art/voices/list.mjs lines.json
import { readFileSync, writeFileSync } from "node:fs";
import { createServer } from "vite";
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const { packs } = await server.ssrLoadModule("/src/games/museum/lines.ts");
writeFileSync(process.argv[2], JSON.stringify(packs(JSON.parse(readFileSync("src/games/quiz/questions.json", "utf8")))));
await server.close();
