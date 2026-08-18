# dsh-mascot
<<<<<<< HEAD

English | [中文](README.zh.md)

Standalone DSH Web plugin for the interactive companion **珂莱塔**. It contributes a frame-wide mascot overlay, productivity helpers, and a model-backed compact chat without modifying the Web layout.

## Features

- Animated pointer-following mascot with click reactions, compact mode, side switching, and quiet mode.
- 25-minute focus and 5-minute break timers with pause, resume, reset, and reload persistence.
- Double-click chat dialog using the deployment's ordinary model and durable Session runtime.
- Dedicated `mascot-chat-` Sessions with a stable 珂莱塔 persona and no inherited work-agent tools.
- Optional Web-search mode using isolated `mascot-chat-search-` Sessions that expose only `web_search`.
- A themed capsule ON/OFF switch that follows light, dark, and personalized palettes.
- Search tool-call frames are treated as intermediate output; the dialog waits for the final textual answer.

## Install

From GitHub (replace `<owner>` with the repository owner):

```sh
dsh plugin --profile web add github:<owner>/dsh-mascot
```

With pnpm 10 or later, the first GitHub installation may ask you to allow the package's `prepare` script in the Web profile's `pnpm-workspace.yaml`. Follow the CLI prompt, then run the installation command again.

From a local checkout:

```sh
dsh plugin --profile web add link:D:/dsh/plugins/dsh-mascot
```

Restart the Web application after installation. Do not enable this standalone package together with a built-in copy of the mascot, because both register the same `shell.overlay` slot id.

The chat surface requires the companion-capable DSH Web runtime that exposes background Session creation and event windows; the current DeepSeek Harness checkout contains that runtime API.

## Development

```sh
npm install
npm run build
npm run typecheck
```

`npm run build` creates the DSH browser handoff at `lib/client.js` and the Host entries at `lib/index.js` and `lib/invariant.js`.

Before publishing, replace `<owner>` in this README and in `SUBMISSION.md` with the GitHub account or organization that owns the repository.

## Storage

Mascot preferences and the latest 40 displayed messages stay in browser storage under `dsh.ui.mascot.v3`. Model conversations are ordinary durable DSH Sessions and follow the deployment's Session persistence configuration.
=======
Carlotta
>>>>>>> 437d21ea63de672e75837e0a2d695437f7dd1936
