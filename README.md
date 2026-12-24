# Razor Rae

Quick browser games about cricket stats. So far there is a one-minute quiz, Name Them All and Top 5.

## Run it on your computer

You need [Node.js](https://nodejs.org/) 22 or newer.

```
npm install
npm run dev
```

Then open the link it prints. `npm test` checks the game rules and the questions.

## Where things are

- `src/home.tsx` and `src/pictures.tsx`: the home page boxes and their drawings
- `src/shared/styles.css`: colours for the dark and light themes, at the top
- `src/games/quiz/engine.ts`: the quiz rules. Change points, skip cost and round length in `RULES`.
- `src/games/quiz/Quiz.tsx`: the quiz screens
- `src/games/quiz/questions.json`: approved questions only
- `src/games/name-them-all/`: the second game, laid out the same way. Its approved lists go in `conditions.json`.
- `src/games/top-5/`: the third game. Its headings go in `headings.json`.
- `src/shared/Stadium.tsx`: the stadium the games are played in, with the bat, ball and stumps
- `src/shared/sound.ts`: the music and sound effects. The two tunes are in `src/shared/music/`. Change `MUSIC_VOLUME` to make them louder.
- `src/shared/matchName.ts`: decides which typed names count as right. Add nicknames in `ALSO`.
- `src/shared/`: the parts all games use, such as the theme and sound

Every change to `main` is tested and then published by `.github/workflows/deploy.yml`.

Match data comes from [Cricsheet](https://cricsheet.org/), under the
[Open Data Commons Attribution License](https://opendatacommons.org/licenses/by/1-0/).
