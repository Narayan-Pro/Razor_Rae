# Razor Rae

Quick browser games about cricket stats. The main one is The Stolen Trophy, a 3D mystery with cricket questions. There are five quick games too: Arrange in Order, Higher or Lower, a one-minute quiz, Name Them All and Top 5.

## Run it on your computer

You need [Node.js](https://nodejs.org/) 22 or newer.

```
npm install
npm run dev
```

Then open the link it prints. `npm test` checks the game rules and the questions.

## Where things are

- `src/home.tsx` and `src/home/`: the front page and its pictures, which are made by `art/characters/opening.py`
- `src/games/museum/`: The Stolen Trophy
- `public/share.jpg`: the picture shown beside a shared link, made by `node art/share.cjs`. Its words, and the site's address, are in `vite.config.ts`.
- `src/shared/styles.css`: the look of the quick games, with the colours at the top
- `src/shared/Shell.tsx` and `src/shared/room/`: the museum wall behind the quick games, and Rae, who stands beside them. `rae.ts` changes the pose.
- `src/games/arrange-in-order/` and `src/games/higher-or-lower/`: quick versions of two games from the story. The rules, lists and voices are shared with it, in `order.ts` and `higher.ts` of `src/games/museum/`.
- `src/games/quiz/engine.ts`: the quiz rules. Change points, skip cost and round length in `RULES`.
- `src/games/quiz/Quiz.tsx`: the quiz screens
- `src/games/quiz/questions.json`: approved questions only
- `src/games/name-them-all/`: the second game, laid out the same way. Its approved lists go in `conditions.json`. It has no clock.
- `src/games/top-5/`: the third game. Its headings go in `headings.json`.
- `src/games/top-5/match/`: the 3D ground, glass screens and ball for Top 5, made with three.js. Player photos are in
  `players/`, two files each (the player, and what was behind them), and `photos.json` says who took each one and under
  which licence. Use only free-licence photos. Devices that cannot draw 3D get the simple board in `Simple.tsx`.
- `src/shared/sound.ts`: the sound switch, and the notes that effects are made of. The effects, music and voices are in `src/games/museum/audio.ts`.
- `src/shared/matchName.ts`: decides which typed names count as right. Add nicknames in `ALSO`.
- `src/shared/`: the parts all games use, such as the answer box and sound

Every change to `main` is tested and then published by `.github/workflows/deploy.yml`.

Match data comes from [Cricsheet](https://cricsheet.org/), under the
[Open Data Commons Attribution License](https://opendatacommons.org/licenses/by/1-0/).
