import { test } from "node:test";
import assert from "node:assert/strict";
import { GridMovement } from "../src/game/systems/GridMovement.js";

// 7x5 room, walls on the border plus one pillar at (3,2).
const MAP = ["#######", "#.....#", "#..#..#", "#.....#", "#######"];
const blocked = (x, y) => MAP[y]?.[x] !== ".";

const queue = (...dirs) => ({ consume: () => dirs.shift() ?? null, items: dirs });

function mover(x, y, extra = {}) {
  const log = { stops: [], entered: [], bumps: 0 };
  const m = new GridMovement({
    x,
    y,
    isBlocked: blocked,
    onEnter: (tx, ty) => (log.entered.push([tx, ty]), true),
    onStop: (tx, ty) => log.stops.push([tx, ty]),
    onBump: () => log.bumps++,
    ...extra,
  });
  return { m, log };
}

const run = (m, input, seconds = 2, speed = 15) => {
  for (let t = 0; t < seconds; t += 1 / 60) m.update(1 / 60, speed, input);
};

test("slides in all four directions until blocked", () => {
  const { m } = mover(1, 1);
  run(m, queue("right"));
  assert.deepEqual([m.tx, m.ty, m.moving], [5, 1, false]);
  run(m, queue("down"));
  assert.deepEqual([m.tx, m.ty], [5, 3]);
  run(m, queue("left"));
  assert.deepEqual([m.tx, m.ty], [1, 3]);
  run(m, queue("up"));
  assert.deepEqual([m.tx, m.ty], [1, 1]);
});

test("stops exactly on a whole tile next to an inner wall", () => {
  const { m, log } = mover(1, 2);
  run(m, queue("right"));
  assert.deepEqual([m.tx, m.ty], [2, 2]);
  assert.equal(m.x, 2);
  assert.deepEqual(log.stops.at(-1), [2, 2]);
});

test("pressing into a wall bumps and does not move", () => {
  const { m, log } = mover(1, 1);
  run(m, queue("up"));
  assert.deepEqual([m.tx, m.ty, m.moving], [1, 1, false]);
  assert.equal(log.bumps, 1);
});

test("cannot turn mid-slide; buffered input fires on stop", () => {
  const { m } = mover(1, 1);
  const input = queue("right");
  m.update(1 / 60, 15, input); // starts sliding right
  assert.ok(m.moving);
  input.items.push("down"); // pressed mid-slide
  m.update(1 / 60, 15, input);
  assert.equal(m.dir, "right", "still sliding right");
  run(m, input);
  assert.deepEqual([m.tx, m.ty], [5, 3], "down executed after reaching the right wall");
});

test("rapid inputs in a single long frame resolve deterministically", () => {
  const { m } = mover(1, 1);
  m.update(5, 15, queue("right", "down", "left", "up"));
  assert.deepEqual([m.tx, m.ty, m.moving], [1, 1, false]);
});

test("speed is frame-rate independent", () => {
  const a = mover(1, 1).m;
  const b = mover(1, 1).m;
  const ia = queue("right");
  const ib = queue("right");
  for (let i = 0; i < 6; i++) a.update(1 / 60, 15, ia); // 0.1s
  for (let i = 0; i < 3; i++) b.update(1 / 30, 15, ib); // 0.1s
  assert.ok(Math.abs(a.x - b.x) < 1e-9);
});

test("onEnter returning false halts on that tile (death/exit)", () => {
  const { m } = mover(1, 1, { onEnter: (x) => x !== 3 });
  run(m, queue("right"));
  assert.deepEqual([m.tx, m.moving], [3, false]);
});
