# Board Games

An initial Next.js app for a future collection of Yahtzee, Othello, Connect 4,
and Battleship. The games have **not** been integrated yet.

## Getting started

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Run `npm run lint` and
`npm run build` to validate the app.

## Bringing the games together

The sibling projects use Next.js 16.4.6, React 19.3.1, TypeScript, the App
Router, CSS Modules, and Socket.IO. They can be combined in one application,
but their existing code cannot simply be copied without changes.

A possible migration is to move one game at a time under routes such as
`/yahtzee`, `/othello`, `/connect-4`, and `/battleship`, keeping each game's
components, rules, and tests separate initially. Update its internal links,
invite URLs, metadata, global styles, and public asset paths as it moves.
Several projects have identically named assets such as `/logo.svg`; namespace
them by game. Shared components and styling can be extracted after the games
work together.

Multiplayer needs special attention: all four games currently initialize a
Socket.IO server from `/api/socket`, use the default Socket.IO transport path,
and store rooms in memory. Some also use the same `server.io` property. A
combined app needs an intentionally shared server with isolated game
namespaces and room handling, or separate Socket.IO paths and initialization.
Simply copying the handlers would conflict. Preserve each game's validation,
reconnection behavior, and room isolation, and test multiple games at once.

The current multiplayer implementations require a persistent Node.js server
and WebSocket-capable proxy. Rooms are lost on restart; scaling across server
instances requires suitable shared state and Socket.IO session routing. The
starter app does not yet include multiplayer infrastructure.
