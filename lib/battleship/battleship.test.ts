import assert from "node:assert/strict";
import { test } from "vitest";
import { canPlace, cells, cpuTarget, defeated, fire, FLEET, isSunk, placeFleetShip, randomFleet, shotEffect, type Board, type Ship } from "./battleship";

test("placement rejects overlap and out-of-bounds ships, but allows touching", () => {
  const ship: Ship = { ...FLEET[0], start: { row: 0, col: 0 }, orientation: "horizontal" };
  assert.equal(canPlace([], ship), true);
  assert.equal(canPlace([ship], { ...FLEET[1], start: { row: 0, col: 4 }, orientation: "vertical" }), false);
  assert.equal(canPlace([ship], { ...FLEET[1], start: { row: 1, col: 0 }, orientation: "horizontal" }), true);
  assert.equal(canPlace([], { ...ship, start: { row: 0, col: 6 } }), false);
  assert.equal(canPlace([], { ...ship, start: { row: -1, col: 0 } }), false);
});

test("ships can be placed in any order and moved without overlapping", () => {
  const destroyer: Ship = { ...FLEET[4], start: { row: 0, col: 0 }, orientation: "horizontal" };
  const carrier: Ship = { ...FLEET[0], start: { row: 1, col: 0 }, orientation: "horizontal" };
  const ships = placeFleetShip([destroyer], carrier);
  assert.ok(ships);
  const moved = placeFleetShip(ships, { ...destroyer, start: { row: 0, col: 1 } });
  assert.ok(moved);
  assert.equal(moved.length, 2);
  assert.deepEqual(moved.find((ship) => ship.name === destroyer.name)?.start, { row: 0, col: 1 });
  assert.equal(placeFleetShip(ships, { ...destroyer, start: { row: 1, col: 1 } }), null);
  assert.equal(placeFleetShip(ships, { ...destroyer, start: { row: 0, col: 9 } }), null);
  assert.deepEqual(ships.find((ship) => ship.name === destroyer.name)?.start, destroyer.start);
});

test("rotating a placed ship keeps its start and rejects overlap or the edge", () => {
  const ship: Ship = { ...FLEET[4], start: { row: 0, col: 0 }, orientation: "horizontal" };
  const blocker: Ship = { ...FLEET[3], start: { row: 1, col: 0 }, orientation: "horizontal" };
  const rotated = placeFleetShip([ship], { ...ship, orientation: "vertical" });
  assert.deepEqual(rotated, [{ ...ship, orientation: "vertical" }]);
  assert.equal(placeFleetShip([ship, blocker], { ...ship, orientation: "vertical" }), null);
  const edge = { ...ship, start: { row: 9, col: 0 } };
  assert.equal(placeFleetShip([edge], { ...edge, orientation: "vertical" }), null);
});

test("random fleets contain all ships without overlapping or leaving the board", () => {
  for (let i = 0; i < 50; i++) {
    const ships = randomFleet();
    assert.deepEqual(ships.map((ship) => ship.name), FLEET.map((ship) => ship.name));
    ships.forEach((ship, index) => assert.equal(canPlace(ships.slice(0, index), ship), true));
  }
});

test("shots track hits, misses, sinking and victory; invalid shots are rejected", () => {
  const ships = randomFleet();
  let board: Board = { ships, shots: [] };
  const first = cells(ships[0])[0];
  board = fire(board, first);
  assert.equal(board.shots[0].hit, true);
  assert.equal(isSunk(ships[0], board.shots), false);
  assert.throws(() => fire(board, first));
  assert.throws(() => fire(board, { row: 10, col: 0 }));
  const miss = Array.from({ length: 100 }, (_, i) => ({ row: Math.floor(i / 10), col: i % 10 }))
    .find((position) => !ships.some((ship) => cells(ship).some((cell) => cell.row === position.row && cell.col === position.col)));
  assert.ok(miss);
  board = fire(board, miss);
  assert.equal(board.shots[1].hit, false);
  for (const ship of ships) for (const position of cells(ship)) {
    if (!board.shots.some((shot) => shot.row === position.row && shot.col === position.col)) board = fire(board, position);
  }
  assert.equal(isSunk(ships[0], board.shots), true);
  assert.equal(defeated(board), true);
  assert.equal(defeated({ ships: [], shots: [] }), false);
});

test("easy CPU can choose any untried square", () => {
  assert.deepEqual(cpuTarget({ ships: [], shots: [] }, "easy", () => 0), { row: 0, col: 0 });
  assert.deepEqual(cpuTarget({ ships: [], shots: [] }, "easy", () => 0.999), { row: 9, col: 9 });
});

test("medium CPU targets untried squares next to an unsunk hit", () => {
  const ship: Ship = { ...FLEET[0], start: { row: 4, col: 4 }, orientation: "horizontal" };
  const board: Board = { ships: [ship], shots: [{ row: 4, col: 4, hit: true }, { row: 3, col: 4, hit: false }] };
  for (let i = 0; i < 20; i++) {
    const target = cpuTarget(board, "medium");
    assert.equal(Math.abs(target.row - 4) + Math.abs(target.col - 4), 1);
    assert.notDeepEqual(target, { row: 3, col: 4 });
  }
});

test("hard CPU uses valid ship placements to follow up on a hit", () => {
  const ship: Ship = { ...FLEET[0], start: { row: 4, col: 4 }, orientation: "horizontal" };
  const board: Board = { ships: [ship], shots: [{ row: 4, col: 4, hit: true }, { row: 3, col: 4, hit: false }] };
  const target = cpuTarget(board, "hard", () => 0);
  assert.equal(Math.abs(target.row - 4) + Math.abs(target.col - 4), 1);
  assert.notDeepEqual(target, { row: 3, col: 4 });
});

test("shot effects distinguish misses, hits and sunk ships", () => {
  const ship: Ship = { ...FLEET[4], start: { row: 0, col: 0 }, orientation: "horizontal" };
  let board: Board = { ships: [ship], shots: [] };
  board = fire(board, { row: 1, col: 0 });
  assert.equal(shotEffect(board, board.shots[0]), null);
  board = fire(board, { row: 0, col: 0 });
  assert.equal(shotEffect(board, board.shots[1]), "hit");
  board = fire(board, { row: 0, col: 1 });
  assert.equal(shotEffect(board, board.shots[2]), "bomb");
});
