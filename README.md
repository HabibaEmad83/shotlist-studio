# Shot list studio

A single page that reads a shot list, checks it, draws its rhythm, and gives you the prompts for every shot. Open it on a phone, paste a CSV, done.

It is the browser version of the command line tools in [ai-brand-film-workflow](https://github.com/HabibaEmad83/ai-brand-film-workflow), for the moments when a terminal is not the tool in your hand.

## What it does

- **Checks the list** the same way the command line validator does: missing columns, duplicate shot numbers, durations that are not numbers, empty camera or acceptance fields, a `must_keep` that is not yes or no.
- **Draws the rhythm.** One bar per shot, width and height from the duration, holds of 1.5s or more in orange. A 24-shot film reads as fast or slow in one glance.
- **Gives the prompts.** Every row expands into a still prompt and a video prompt, written from the row and the documented rules: one action, camera and height named, the brand element pinned, the negative list short.

## How to use it

1. Download or clone this repository.
2. Open `index.html` in a browser. There is no build step, no install, no server.
3. Paste a shot list, or choose a CSV file.

Nothing is uploaded and nothing is stored. The page has no network calls at all, so it works offline and on a phone from a local file.

## The CSV format

```
shot,duration_s,subject_action,camera_angle,camera_height,lens,lighting,movement,must_keep,acceptance
1,0.53,two hands untie the cloth tie,"front, close on the hands",at the sack mouth,,warm daylight,"hands move, camera still",no,the tie comes undone
```

Quoted fields can contain commas. `lens`, `lighting` and `movement` may be empty; the prompt falls back to a stated default rather than inventing a look.

## Tests

```bash
node tests/test_app.js
```

Eleven tests over the parsing, the validation, the statistics and both prompt builders. No dependencies: plain node, plain `assert`. CI runs them on every push.

## Status

Early. The rules are the ones the Python tools use, so a list that passes here passes there. What it does not do yet: write files, compare clip durations, or draw a deck. Those live in the command line tools.

## License

MIT, see [LICENSE](LICENSE).
