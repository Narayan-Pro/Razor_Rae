# Razor Rae

Quick browser games about cricket stats. The first is a one-minute quiz.

## Run it on your computer

You need [Node.js](https://nodejs.org/) 22 or newer.

```
npm install
npm run dev
```

Then open the link it prints. `npm test` checks the game rules and the questions.

## Where things are

- `src/home.tsx`: the home screen
- `src/home.tsx` and `src/pictures.tsx`: the home page boxes and their drawings
- `src/shared/styles.css`: colours for the dark and light themes, at the top
- `src/games/quiz/engine.ts`: the quiz rules. Change points, skip cost and round length in `RULES`.
- `src/games/quiz/Quiz.tsx`: the quiz screens
- `src/games/quiz/questions.json`: approved questions only
- `src/shared/matchName.ts`: decides which typed names count as right. Add nicknames in `ALSO`.
- `src/shared/`: the parts all games use, such as the theme and sound

Every change to `main` is tested and then published by `.github/workflows/deploy.yml`.

Match data comes from [Cricsheet](https://cricsheet.org/), under the
[Open Data Commons Attribution License](https://opendatacommons.org/licenses/by/1-0/).
