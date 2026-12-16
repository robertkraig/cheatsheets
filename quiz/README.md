# TypeScript → Python quiz

Random multiple-choice questions built from `JavaScriptToPythonDev.md`. Pick the
TypeScript version, then the Python version. Both right earns 1 point.

[![Demo: picking a topic, answering in TypeScript then Python, and reviewing the results](docs/demo.gif)](docs/demo.mp4)

_Sped up 3x. Click for the full-quality video._

## Run it

Needs [uv](https://docs.astral.sh/uv/), Node and make. From `quiz/`:

```sh
make run
```

Open http://127.0.0.1:8000. The cheat sheet is at `/cheatsheet`.

Python only serves JSON and the built files. `web/index.html` loads the
React app, which does all the rendering, including the markdown. Every page path returns that
same file; add new pages to the router in `web/src/main.tsx`.

Use `make run PORT=9000` for another port, or `make` to list every command.

`make dev` runs both servers with live reload; open the URL Vite prints. With
`make run`, restart after editing the questions, since they load at startup.
Cheat sheet edits need a restart in both modes.

## Add a question

Add an entry to `data/questions.yaml`. `subject` is the name shown in the
strong/weak list. `help` takes exact heading text from the
cheat sheet, and the server won't start if a heading doesn't exist.

```sh
make test
```
