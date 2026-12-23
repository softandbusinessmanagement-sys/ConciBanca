import assert from "node:assert/strict";
import test from "node:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  getDashboard,
  getMovements,
  importMovements,
  loadDatabase,
  matchMovements,
  resetDatabase,
} from "../server/store.mjs";

function withTempData(run) {
  const directory = mkdtempSync(join(tmpdir(), "concibanca-"));
  const previous = process.env.CONCIBANCA_DATA_FILE;
  process.env.CONCIBANCA_DATA_FILE = join(directory, "db.json");

  try {
    return run();
  } finally {
    if (previous === undefined) delete process.env.CONCIBANCA_DATA_FILE;
    else process.env.CONCIBANCA_DATA_FILE = previous;
    rmSync(directory, { recursive: true, force: true });
  }
}

test("inicializa la base local con los datos demostrativos", () => {
  withTempData(() => {
    const database = loadDatabase();

    assert.equal(database.companies.length, 1);
    assert.equal(database.bankMovements.length, 7);
    assert.equal(database.accountingMovements.length, 6);
  });
});

test("calcula las métricas del panel desde los movimientos", () => {
  withTempData(() => {
    assert.deepEqual(getDashboard(), {
      bankMovements: 7,
      accountingMovements: 6,
      matched: 4,
      difference: 0,
      percentage: 57,
    });
  });
});

test("relaciona movimientos y persiste el cambio", () => {
  withTempData(() => {
    const result = matchMovements({
      bankIds: [4, 5, 7],
      accountingIds: [103, 105, 106],
    });

    assert.equal(result.updated, 6);
    assert.ok(result.movements.bank.every(movement => movement.status === "matched"));
    assert.ok(result.movements.accounting.every(movement => movement.status === "matched"));

    const reloaded = getMovements();
    assert.ok(reloaded.bank.every(movement => movement.status === "matched"));
  });
});

test("no cuenta dos veces un movimiento ya relacionado", () => {
  withTempData(() => {
    matchMovements({ bankIds: [4], accountingIds: [103] });
    const second = matchMovements({ bankIds: [4], accountingIds: [103] });

    assert.equal(second.updated, 0);
  });
});

test("importa movimientos con identificadores nuevos", () => {
  withTempData(() => {
    const result = importMovements("bank", [
      {
        date: "10/01/2026",
        description: "DEPOSITO DE PRUEBA",
        amount: 250,
        type: "Ingreso",
        reference: "T-1",
      },
    ]);

    assert.equal(result.added, 1);
    assert.equal(result.movements[0].id, 8);
    assert.equal(result.movements[0].status, "pending");
    assert.equal(getMovements().bank.length, 8);
  });
});

test("rechaza una importación sin origen válido", () => {
  withTempData(() => {
    assert.throws(
      () => importMovements("otro", [{ amount: 1, type: "Ingreso", description: "X" }]),
      error => error.status === 400,
    );
  });
});

test("restaura los datos demostrativos", () => {
  withTempData(() => {
    matchMovements({ bankIds: [4], accountingIds: [103] });
    resetDatabase();

    assert.equal(getMovements().bank.filter(movement => movement.status === "matched").length, 4);
  });
});
