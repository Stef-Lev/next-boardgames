# Board Games

A collection of Yahtzee, Othello, Connect 4, and Battleship. Single-player and
online multiplayer modes are available for all four games from the home page.
All four games offer easy, medium, and hard CPU difficulty levels.
Select **How to play** below a game's buttons to open its rules without leaving
the home page.

## Getting started

Requires Node.js 22.12 or newer within the 22.x line, or Node.js 24 or newer.
This satisfies the application and development tooling requirements.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Available checks and
component tools:

```bash
npm run lint
npm test
npm run build
npm run storybook
npm run build-storybook
```

Storybook runs at [http://localhost:6006](http://localhost:6006). The catalog
contains shared UI elements and game-specific components from all four
projects. Stories live in the root `stories` directory. Board and setup
stories use local example state; they do not connect to multiplayer servers.
In most cases, the `next-yahtzee` sibling project is the reference for the
migration. Reusable components are in `components/shared`, with props for
game-specific variations. Game-only components remain in their respective
game folders.

Components accept an optional `className` alongside their built-in styles.
For `TextField` and `Select`, it styles the input or dropdown trigger; for
`AudioSettings`, it styles the trigger, while `dialogClassName` styles the dialog. `CpuGame`
forwards its class to its game board. `FleetSetup` uses a `display: contents`
wrapper by default; override `display` when the wrapper itself needs a box.
Normal CSS cascade and specificity determine which styles win.

The shared `RematchDialog` accepts multiplayer match and suggestion state,
the opponent's name, a disabled flag, and an `onSuggest` callback. Use that
callback for both suggesting and accepting a rematch; the multiplayer game
must supply the state and handle starting the next match. Multiplayer is not
integrated yet.

`TutorialCard` is shared by all games and uses Yahtzee's card styling.
Pass a `title`, optional `aboveTitle`, and any React `children`, such as text,
lists, or game-specific rule tables. `mode` selects `"dark"` (the default) or
`"light"`; `as="aside"` changes the default section to an aside when the card
is supplementary. The caller supplies and styles its own content.

`Brand` provides the shared game header logo, caption, name, and home link.
Pass `name`, `caption`, and `logoSrc`; use `href` and `ariaLabel` to customize
the link, `titleAs="h1"` when it is the page heading, and `responsive` for
standard, compact, or non-collapsing layouts.

`PageCard` provides a full-page card with a back link, eyebrow, title, intro,
and arbitrary children. Its back link defaults to the home page; `backHref` and
`backLabel` can adapt it for other game pages.

`TextField` and `Select` use React Aria Components. The text field retains a
native input for accessibility and form behavior; the dropdown uses a custom
listbox with keyboard support. Pass `Select` an `options` array and handle
selection with `onChange(value)`; `name` enables normal form submission.

Storybook's **Main elements / Pages / Error page** includes 404 and 500
examples. `ErrorPage` accepts custom content and actions; `ButtonLink` provides
a button-styled navigation link. These are components and examples, not yet
application error routes.

Shared colors, typography, font sizes, weights, and spacing are defined as CSS
custom properties in `ui/tokens.css`. They are loaded by the app and Storybook;
see **Main elements / Foundations / Design tokens** in Storybook. They are
used by shared and game-specific components without changing the existing
homepage styles.

## Translations

The app and Storybook use `next-intl` with English as the only active locale;
there is no language selector or locale-specific routing yet. English copy for
the current app and migrated components is in `messages/shared/en.json` and
`messages/<game>/en.json` (using `connect-4` for the folder). The combined
namespaces are defined in `i18n/messages.ts`; the Connect 4 namespace is
`connect4`. Storybook-only sample copy is also catalogued. Developer-facing
story names and fixture player names are not product translations.

Use `useTranslations` in components and `getTranslations` in server functions.
Keep sentences, including accessibility labels, in the catalog and use ICU
arguments for dynamic values instead of concatenating translated fragments.
Game model identifiers and multiplayer protocol values must remain stable.
Tests rendering translated components need a provider; `test-utils/intl.tsx`
provides an English wrapper that fails on missing messages.

To add another language later, create matching catalogs, expand the locale type,
and update `i18n/request.ts` and the message loading to select the appropriate
locale. Update the Storybook provider and its static example arguments as well.
Locale selection, routing, and translations for game pages not yet migrated
will need to be implemented as part of that work.

## Bringing the games together

The sibling projects use Next.js 16.4.6, React 19.3.1, TypeScript, the App
Router, CSS Modules, and Socket.IO. They can be combined in one application,
but their existing code cannot simply be copied without changes.

Single-player routes live at `/<game>/single` and multiplayer routes at
`/<game>/multi`. Every multiplayer game supports private room invites and an
online player lobby for challenging available players. Each game retains its
own room creation, joining, turn validation, reconnect, and rematch behavior.
Enter a nickname first, then create a private room, join using its displayed
room code or invite link, or challenge an online player. Click the room code
to copy it. In Connect 4 and
Othello, a room creator or online challenger gets their selected color; their
opponent plays the other color. Yahtzee and Battleship use longer room codes.

The app caches its home page and all four single-player games for offline use.
Open the app while online once to let the service worker cache the pages and
their assets; afterwards, the games can be reopened or refreshed without a
connection. This requires a browser that supports service workers and a secure
context (HTTPS, or localhost during development). Next.js assets are refreshed
from the network when available and fall back to the offline cache.

Battleship's music, hit, and sinking sound files are available in
`public/audio/battleship`.

The single `/api/socket` endpoint starts one Socket.IO server. It registers
separate `/yahtzee`, `/othello`, `/connect-4`, and `/battleship` namespaces,
with game-specific room handlers under `lib/<game>/socket-server.ts`. Client
startup and cleanup are shared through `lib/shared/socket-client.ts`. This
keeps room events and in-memory state isolated while allowing all games to
share the same HTTP server.

Multiplayer requires a persistent Node.js server and a WebSocket-capable
proxy. Rooms are kept in memory and are lost on restart; multi-instance
deployment requires shared room state and Socket.IO session routing.

See the [migration plan](./MIGRATION.md) for the initial stages, proposed
structure, and practices.
