import assert from "node:assert/strict";
import test from "node:test";
import { findMatches } from "../frontend/src/matching.ts";

test("relaciona movimientos del mismo tipo e importe", () => {
  const matches = findMatches(
    [{ id: 1, amount: 1500, type: "Egreso", status: "possible" }],
    [{ id: 101, amount: 1500, type: "Egreso", status: "possible" }],
  );

  assert.deepEqual(matches, [{ bankId: 1, accountingId: 101, amount: 1500 }]);
});

test("no relaciona importes distintos", () => {
  const matches = findMatches(
    [{ id: 1, amount: 1500, type: "Egreso", status: "possible" }],
    [{ id: 101, amount: 5160, type: "Egreso", status: "possible" }],
  );

  assert.deepEqual(matches, []);
});

test("no relaciona tipos distintos", () => {
  const matches = findMatches(
    [{ id: 1, amount: 1404, type: "Egreso", status: "possible" }],
    [{ id: 101, amount: 1404, type: "Ingreso", status: "possible" }],
  );

  assert.deepEqual(matches, []);
});

test("no reutiliza un movimiento contable para dos bancarios", () => {
  const matches = findMatches(
    [
      { id: 1, amount: 1325, type: "Ingreso", status: "possible" },
      { id: 2, amount: 1325, type: "Ingreso", status: "possible" },
    ],
    [{ id: 101, amount: 1325, type: "Ingreso", status: "possible" }],
  );

  assert.deepEqual(matches, [{ bankId: 1, accountingId: 101, amount: 1325 }]);
});

test("ignora movimientos ya conciliados", () => {
  const matches = findMatches(
    [{ id: 1, amount: 1404, type: "Egreso", status: "matched" }],
    [{ id: 101, amount: 1404, type: "Egreso", status: "possible" }],
  );

  assert.deepEqual(matches, []);
});

test("devuelve una lista vacía sin movimientos", () => {
  assert.deepEqual(findMatches([], []), []);
});
