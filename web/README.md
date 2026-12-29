# Anime Meadow in the browser

A Three.js / WebGL 2 port of [Andrew DiZenzo's Clay scene](../README.md).
The original project at the repository root still runs with `clay run`.
The browser build uses the same scene, shaders, and assets, without requiring Clay or a second checkout.

## Run locally

Use Node.js 22 or later with npm and a WebGL 2 browser. From the repository root:

```sh
cd web
npm ci
npm start
```

Open [http://127.0.0.1:8654/](http://127.0.0.1:8654/). Stop the server with Ctrl+C.
On macOS you can instead double-click **Start Anime Meadow.command**. It installs missing
dependencies on first launch, builds, and opens an available local port in your default browser.

Drag to look around, use WASD or the arrows to walk, hold Shift to run, and use Q/E
or the wheel to change height. Space restarts the reveal. M toggles sound.
Browsers may wait for a click or keystroke before playing audio.

- Append `?lite` for less foliage and simpler rendering.
- Run `npm run build` in this folder to create a static `dist/` directory. Serve it over HTTP, not `file://`.
  Rebuild after editing the source. The bundle uses relative asset URLs and includes the project,
  Three.js and font license notices.
- Run `npm test` with Google Chrome installed. The smoke test builds the scene and uses a temporary
  loopback port. It checks rendered pixels, camera input, mute state and replay in desktop,
  portrait and low-detail modes. Screenshots go to `shots/`. Portrait is a simulated viewport.

## What changes in the browser?

`build.mjs` aliases the two Clay imports for this build only. `bridge.js` provides the renderer,
asset loading, audio and input. `modeling.js` supplies the primitives used by the original
`models/arena.ts`; bevels and lettering differ slightly. `host.js` calls the original frame
functions and adapts depth direction, instanced transforms, lights and foliage shadows to WebGL.
The shader adjustments target the [original revision](https://github.com/andrewtdiz/anime-meadow/tree/2b8ebe1bd25abede1ca88bc25ca9e80ad8ca8ce7);
run the smoke test after merging upstream shader changes.
This is a scene-specific port, not a general Clay runtime or a performance comparison.
