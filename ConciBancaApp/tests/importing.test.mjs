import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { parseAmount, parseRows, parseWorkbookData } from "../frontend/src/importing.ts";

test("interpreta importes en distintos formatos", () => {
  assert.equal(parseAmount(1500), 1500);
  assert.equal(parseAmount("1,500.00"), 1500);
  assert.equal(parseAmount("1500,25"), 1500.25);
  assert.equal(parseAmount("S/ 1.234,56"), 1234.56);
  assert.equal(parseAmount("(1,500.00)"), -1500);
  assert.ok(Number.isNaN(parseAmount("")));
});

test("detecta la cabecera después de filas de título", () => {
  const rows = [
    ["REPORTE DE PRUEBA"],
    [],
    ["FECHA", "DESCRIPCION", "IMPORTE"],
    ["01/01/2026", "PAGO A PROVEEDOR", 1500],
    ["02/01/2026", "COBRO CLIENTE", 800],
    ["", "TOTAL", 2300],
  ];

  const result = parseRows(rows);

  assert.equal(result.length, 2);
  assert.deepEqual(result[0], {
    date: "01/01/2026",
    description: "PAGO A PROVEEDOR",
    amount: 1500,
    type: "Ingreso",
    reference: "",
  });
});

test("calcula el tipo con columnas de cargo y abono", () => {
  const rows = [
    ["DESCRIPCION", "CARGO", "ABONO"],
    ["PAGO DE SERVICIO", "300.00", ""],
    ["DEPOSITO", "", "500.00"],
  ];

  const result = parseRows(rows);

  assert.equal(result.length, 2);
  assert.equal(result[0].type, "Egreso");
  assert.equal(result[0].amount, 300);
  assert.equal(result[1].type, "Ingreso");
  assert.equal(result[1].amount, 500);
});

test("devuelve una lista vacía si no hay cabecera reconocible", () => {
  assert.deepEqual(parseRows([["SOLO UN TITULO"], ["OTRA FILA"]]), []);
});

test("lee el reporte de notas de pago real", () => {
  const file = readFileSync(
    new URL("../frontend/public/samples/Reporte Notas de Pago en Cartera Enero 2026.xls", import.meta.url),
  );

  const rows = parseWorkbookData(file);

  assert.ok(rows.length >= 3, `se esperaban filas, se obtuvieron ${rows.length}`);
  assert.ok(rows.every(row => row.description && row.amount > 0));
});
