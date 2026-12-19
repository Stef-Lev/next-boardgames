# Board games migration plan

## Goal and scope

Bring the four sibling projects into one Next.js application without losing
their gameplay, appearance, accessibility, or multiplayer behavior. The
current app includes single-player and multiplayer routes for all four games.
Game home and instruction pages remain outside the integrated app.

This document defines the first two stages. The order and scope of subsequent
stages will be discussed later; the proposed structure below is a guide, not a
commitment to a particular implementation.

## Stage 1: Dependencies and development tooling

1. Recheck each sibling's `package.json` and lockfile before installing
   anything, including compatibility and security of the resolved versions.
   The local Connect 4 repository is named `next-connect-4`.
2. Consolidate dependencies used by all four games:
   - Next.js 16.4.6, React and React DOM 19.3.1.
   - Socket.IO and Socket.IO client `^4.8.4`.
   - TypeScript, React and Node type definitions, ESLint, and
     `eslint-config-next`. Keep runtime packages in dependencies and
     development tools and types in dev dependencies.
3. Inventory dependencies that are not common to all games as well. Font
   Awesome is used by Yahtzee, Connect 4, and Battleship; `@dnd-kit/core` is
   used by Battleship. They are installed in preparation for their components.
4. Add Vitest for tests and Storybook for component development. Choose
   versions and a Storybook Next.js framework compatible with the installed
   Next.js, React, and Node versions. Set up scripts and any required
   configuration, and document how to run them.
5. The sibling tests currently use `tsx --test` and `node:test`, not Vitest.
   Plan an explicit conversion or a temporary separate runner when migrating
   those tests; do not assume Vitest will discover and execute them unchanged.
   Preserve their assertions and add tests for any migration regressions.
6. Review the `ws` override used by Othello, Connect 4, and Battleship against
   the consolidated dependency tree rather than copying it blindly. Retain
   necessary safeguards and verify that the resolved versions work.

The installed toolchain requires Node.js 22.12 or later within Node 22, or
Node 24 or later. The dependency review found `ws` 8.23.1 or 8.23.2 in the
sibling lockfiles; the override resolves to 8.23.2 in this application.

**Done when:** dependencies and lockfile are consistent, the app still builds
and lints, Vitest runs a working test, Storybook starts and builds, and the
commands are documented. Adding the tools does not itself migrate the games.

## Stage 2: Shared components and Storybook

Shared design tokens live in `ui/tokens.css` and are available to both the app
and Storybook. The palette and scales draw on values found across the four
games, with a 16px-equivalent base size; both existing body-font stacks are
retained. Apply tokens as components are reviewed, and check contrast for
each text and background combination.

1. Compare components across all four projects, including their props,
   styling, keyboard and screen-reader behavior, and game-specific variants.
   Similar names do not guarantee interchangeable behavior.
2. Identify genuinely reusable elements and create shared components where
   appropriate. Keep CSS Modules alongside components where practical, as in
   the existing projects. Avoid forcing visually or behaviorally different
   elements into one abstraction.
3. Organize Storybook into two top-level sections:
   - **Main elements:** inputs, typography, dropdowns, buttons, cards, dialogs,
     and other reusable primitives. Examples to investigate include the
     existing `Dialog`, `LinkCard`, `Button`, and `ColorPicker` components.
     Not every listed primitive currently exists in every project.
   - **Games:** game-specific components, grouped by game. Examples include
     Battleship's `SeaBoard` and fleet placement, Connect 4's `GameBoard` and
     discs, Othello's `OthelloBoard`, and Yahtzee's dice and score tables.
     Names such as `BattleshipBoard` or `ConnectFourBoard` are possible future
     names, not claims about existing component names.
   Store all story files under the root `stories` directory, separate from the
   component source.
4. Include every migrated component in Storybook before using it in a game,
   including shared and game-specific elements. Inventory all four projects
   and account for each component, consolidating duplicates only after
   verifying their behavior and variants.
5. Show meaningful states and variants, including disabled, selected, error,
   keyboard interaction, and responsive states where applicable. Use
   representative data and callbacks; stories must not require a live
   multiplayer server or expose credentials.
6. Test shared behavior and interactions, preserve each game's presentation,
   and document any intentional differences before replacing its components.

**Done when:** the component inventory has been reviewed, all components have
been accounted for and the components intended for the unified app have
stories in the two sections, and Storybook and relevant tests pass. Game
integration follows the component catalog rather than preceding it.

The catalog now includes the shared UI primitives and the component inventory
from each game, including Yahtzee's solo and CPU game components. Reusable
dialogs, link cards, buttons, audio settings, color pickers, result overlays,
and strategy tips live under `components/shared`, with props for game-specific
content. Yahtzee is the reference for their shared presentation. Existing game-rule, CPU, and audio-preference tests
were converted to Vitest. Single-player and multiplayer routes are integrated;
the multiplayer server uses one Socket.IO instance with isolated namespaces
and a central `/api/socket` bootstrap.

### Initial component comparison

- Shared `Dialog`, `LinkCard`, `Button`, `AudioSettings`, `GameResult`,
  `ColorPicker`, and `StrategyTip` replace their duplicated game variants.
  Link cards support numbered and icon variants; audio settings receive game
  branding and callbacks while each game retains its own audio logic.
- Othello and Connect 4 have different game-specific `GamePanel`
  implementations.
- Yahtzee and Connect 4 both have a `GameBoard`, but they represent different
  games and must not be merged merely because they share a name.
- The inventory must also include components outside the top-level
  `components` directories, such as Yahtzee's single-player game components.

## Proposed organization

Keep shared code separate from game-specific code. This is illustrative; add
folders as they become necessary rather than creating empty scaffolding.

```text
app/
  page.tsx                       # collection home
  yahtzee/
    page.tsx                     # game home
    single/page.tsx
    multi/page.tsx
    instructions/page.tsx
  othello/                       # same route pattern
  connect-4/
  battleship/
components/
  shared/
  yahtzee/
  othello/
  connect-4/
  battleship/
stories/
  shared/
  yahtzee/
  othello/
  connect-4/
  battleship/
lib/
  shared/
  yahtzee/
  othello/
  connect-4/
  battleship/
public/
  audio/
    yahtzee/
    othello/
    connect-4/
    battleship/
  images/
    yahtzee/
    othello/
    connect-4/
    battleship/
pages/
  api/
    socket.ts                    # shared Socket.IO bootstrap
lib/
  shared/
    socket-client.ts
  yahtzee/socket-server.ts
  othello/socket-server.ts
  connect-4/socket-server.ts
  battleship/socket-server.ts
```

The shared API route bootstraps the single Socket.IO server and registers the
game-specific namespace handlers. Keep game rules and server-only room logic
separated. Assets in `public/audio/yahtzee/`, for example, are addressed as
`/audio/yahtzee/...`.

## Practices and migration considerations

- **Preserve the best of each game.** Compare existing implementations before
  extracting shared logic. Keep game rules, CPU behavior, interactions,
  instructions, audio preferences, and multiplayer features unless a change is
  explicitly agreed. Keep game-specific components and assets in their own
  folders and share only what is truly common.
- **Routes and navigation.** Give each game its own home, solo, multiplayer,
  and instructions routes under its prefix. Update links, redirects,
  metadata, invite URLs, and any tests that reference the original `/`,
  `/single`, `/multi`, and `/instructions` paths.
- **Styles and assets.** Audit global CSS and layouts for conflicting
  selectors; preserve each game's visual identity while establishing shared
  foundations. Namespace images, logos, and audio: multiple projects have
  `public/logo.svg`. Update every asset reference. Connect 4's README says its
  audio is absent, but the inspected repository tracks both listed MP3s;
  verify the assets and update documentation during migration.
- **Multiplayer isolation.** One shared server is initialized at
  `/api/socket`; game-specific handlers register under isolated namespaces.
  Use the shared client lifecycle helper, keep game rooms and protocol types
  separate, and test simultaneous connections across namespaces.
- **Preserve security and sessions.** Keep server-side move and fleet
  validation, Battleship's hidden opponent fleet, and each game's existing
  room, invite, reconnect, rematch, expiration, and lobby behavior where
  applicable. Audit session and local storage keys when sharing an origin.
- **Deployment.** The current multiplayer implementations keep rooms in
  memory and require a persistent Node.js server and WebSocket-capable proxy.
  Rooms are lost on restart; serverless or multi-instance deployment needs a
  suitable shared state and Socket.IO routing strategy. Do not promise
  persistence or horizontal scaling without implementing and testing it.
- **Testing.** Carry over the existing rules, CPU, multiplayer, socket, and
  audio-preference tests where present. The unified socket integration test
  exercises the four namespaces, room creation/joining, Yahtzee matchmaking,
  turn validation, and Battleship's private fleet state. Continue adding
  targeted regressions for shared components and simultaneous sessions. Run
  lint, tests, production build, and Storybook checks as relevant.
- **Accessibility and audio.** Preserve keyboard and touch interactions,
  accessible labels and dialogs, and responsive layouts. Retain independent
  audio settings where supported and start audio only after user interaction.
- **Incremental work.** Integrate and verify one game at a time; keep the
  original repositories unchanged as references. Clearly distinguish
  available games from those not yet integrated.

## Later stages

To be discussed and defined after the first two stages.
