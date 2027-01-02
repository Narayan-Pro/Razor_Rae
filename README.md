# Razor Rae

Two browser games about cricket stats.

- The Stolen Trophy is a 3D mystery with cricket questions.
- Tea Break Cricket is five quick games chalked on a street wall: Ten Balls, Higher or Lower, Arrange in Order, Top 5 and Name Them All. Each has an easy, a medium and an insane level, with the same rules. Today's five is one short round of each, the same for everybody, once a day. After a game you can challenge a friend, also with one game or all of Today's five: the link itself holds the questions and the answers, so nothing is stored on a server.

## Run it on your computer

You need [Node.js](https://nodejs.org/) 22 or newer.

```
npm install
npm run dev
```

Then open the link it prints. `npm test` checks the game rules and the questions.

`npm run build` makes the story in `dist/`, and `npm run build:quick` makes the quick games in `dist-quick/`. Both addresses are at the top of `vite.config.ts`.

Each time `main` changes, Cloudflare Pages builds both games again: The Stolen Trophy at https://the-stolen-trophy.pages.dev and Tea Break Cricket at https://tea-break-cricket.pages.dev.

## Where things are

- `src/home.tsx` and `src/home/`: the story's front page and its pictures, which are made by `art/characters/opening.py`
- `src/games/museum/`: The Stolen Trophy
- `public/share.jpg` and `public/share-quick.jpg`: the pictures shown beside a shared link, made by `node art/share.cjs`. The words are in `vite.config.ts`.
- `src/wall/`: everything around the quick games. `main.tsx` starts them, `Front.tsx` is the front page, `TodaysFive.tsx` and `day.ts` are the daily round, `wall.css` is the look, and `name.ts` has the name.
- `src/wall/lines.ts`: what each quick game asks for, and what makes each level harder
- `src/wall/levels.ts` and `LevelButtons.tsx`: the three levels, with the best score and what has been seen in each
- `src/wall/sound.ts`: the sounds of the quick games. The tune is `src/wall/music/over.mp3`, written by `art/music/wall.py`.
- `src/wall/pictures/`: the wall and the ball, made by `art/wall/wall.py`
- `src/games/arrange-in-order/` and `src/games/higher-or-lower/`: quick versions of two games from the story. The rules, lists and voices are shared with it, in `order.ts` and `higher.ts` of `src/games/museum/`.
  The quick Higher or Lower has longer lists of its own in `lists.json`, and the quick Arrange in Order has marks of its own in `marks.ts`. Their levels are in `engine.ts` and `lists.ts`.
- `src/games/ten-balls/`: ten questions of eight kinds. Change the points in `RULES` of `engine.ts`. The newer questions are in `questions.json`, and `classic.json` gives each of the older ones its level.
- `src/games/quiz/`: the older questions, which the story asks too, and the story's rules for them
- `src/games/name-them-all/`: its lists are in `conditions.json`, which the story shares, and `more.json`. Their levels are in `levels.ts`.
- `src/games/top-5/`: its headings are in `headings.json`, and their levels in `levels.ts`
- `art/lists/ten.py`: makes `questions.json` and `classic.json` of Ten Balls, and `more.json`, from the IPL matches of Cricsheet. Run it with the folder of the matches.
- `src/shared/sound.ts`: the sound switch, and the notes that effects are made of. The effects, music and voices are in `src/games/museum/audio.ts`.
- `src/shared/matchName.ts`: decides which typed names count as right. Add nicknames in `ALSO`.
- `src/shared/`: the parts all games use, such as the answer box and sound

Every change to `main` is tested by `.github/workflows/test.yml` and published by Cloudflare Pages. A failed test does not hold the publishing back, so run `npm test` first.

Match data comes from [Cricsheet](https://cricsheet.org/), under the
[Open Data Commons Attribution License](https://opendatacommons.org/licenses/by/1-0/).
