# Seven Seeds

A small adventure in a large house. Nib is a pet mouse who runs five miles every night and has never gone anywhere.
Tonight his seeds are gone, and the cage door is open.

**[Play it in the browser](https://leucopsi.github.io/mouse-game/)**

![Nib in his cage, in Toy Town, in the kitchen with Dot, and in the winter garden](docs/screenshot.jpg)

- Seven chapters, one night, no fighting. Nib does what a mouse does: gnaws, digs, climbs, sniffs and runs.
- Needs a browser with WebGPU, such as a recent Chrome or Edge on a computer with a graphics card. Tested in Chrome on Windows.
- Runs entirely in the browser. Nothing is sent anywhere; the save stays on your computer.

## Controls

| Key | What it does |
|---|---|
| W A S D, mouse | scurry, look around |
| Space | jump; again in the air: scramble higher |
| Left mouse or E | paws and teeth: gnaw, dig, carry, push |
| Right mouse or C, held | sniff up close, and find the way |
| Shift | dart |
| Q | squeak |
| F | zoomies, when the wheel is full |
| Esc | pause |

Keys can be changed in the options. A gamepad is supported but has not been tested yet.

## Run it yourself

With Node.js 24:

    cd game
    npm ci
    npm run build
    npm run preview

Then open <http://127.0.0.1:5198>. Every push to `main` builds the game and publishes it.

## What is where

- `game/src`: the game, written in TypeScript with three.js (WebGPU) and Rapier
- `pipeline`: scripts that build the models in Blender and prepare textures, music and voice
- `docs`: [engine plan](docs/01-engine-implementation-plan.md), [story](docs/02-scenario.md), [hosting](docs/03-hosting.md)
- [CREDITS.md](CREDITS.md): where everything comes from, and on what terms
