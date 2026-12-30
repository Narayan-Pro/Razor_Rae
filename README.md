# Razor Rae

Quick browser games about cricket stats. The main one is The Stolen Trophy, a 3D mystery with cricket questions. There are three quick games too: a one-minute quiz, Name Them All and Top 5.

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
- `src/shared/styles.css`: colours for the dark and light themes, at the top
- `src/games/quiz/engine.ts`: the quiz rules. Change points, skip cost and round length in `RULES`.
- `src/games/quiz/Quiz.tsx`: the quiz screens
- `src/games/quiz/questions.json`: approved questions only
- `src/games/name-them-all/`: the second game, laid out the same way. Its approved lists go in `conditions.json`.
- `src/games/top-5/`: the third game. Its headings go in `headings.json`.
- `src/games/top-5/match/`: the 3D ground, glass screens and ball for Top 5, made with three.js. Player photos are in
  `players/`, two files each (the player, and what was behind them), and `photos.json` says who took each one and under
  which licence. Use only free-licence photos. Devices that cannot draw 3D get the simple board in `Simple.tsx`.
- `src/shared/Stadium.tsx`: the stadium the games are played in, with the bat, ball and stumps
- `src/shared/sound.ts`: the music and sound effects. The tune is in `src/shared/music/`. Change `MUSIC_VOLUME` to make it louder.
- `src/shared/matchName.ts`: decides which typed names count as right. Add nicknames in `ALSO`.
- `src/shared/`: the parts all games use, such as the theme and sound

Every change to `main` is tested and then published by `.github/workflows/deploy.yml`.

Match data comes from [Cricsheet](https://cricsheet.org/), under the
[Open Data Commons Attribution License](https://opendatacommons.org/licenses/by/1-0/).
