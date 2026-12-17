# Chain Reaction

A turn-based strategy game where you place orbs in cells and trigger chain explosions across the board — rebuilt in 3D for the web, up to 3 players, with real-time state synced via Firebase.

## Features

- 3D rendered board using Three.js and React Three Fiber
- Up to 3 players in the same game
- Chain-reaction explosion mechanics with cell capacity based on board position (corner/edge/center)
- Real-time game state sync via Firebase

## Getting started

```bash
pnpm install
cp .env.example .env.local # fill in your Firebase config
pnpm dev
```

## Deploy

A static SPA served as an assets-only Cloudflare Worker (`chain`) on https://chain.nandanvarma.com.
The `VITE_FIREBASE_*` variables (see `.env.example`) are public build-time values and must be present when building.

```bash
pnpm build
pnpm deploy
```

## Built with

- [Vite](https://vite.dev) + [React Router](https://reactrouter.com) — SPA routing
- [React Three Fiber](https://docs.pmnd.rs/react-three-fiber) + [Three.js](https://threejs.org) — 3D board rendering
- [Firebase](https://firebase.google.com) — realtime multiplayer state
- [Cloudflare Workers](https://workers.cloudflare.com) — static hosting
- TypeScript
