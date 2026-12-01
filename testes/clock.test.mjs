// node --test
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";

const guardado = new Map();
globalThis.localStorage = {
  getItem: (k) => (guardado.has(k) ? guardado.get(k) : null),
  setItem: (k, v) => void guardado.set(k, String(v)),
  removeItem: (k) => void guardado.delete(k),
};

const cfg = await import("../docs/js/config.js");
const { diasParaProva, limite, diaISO, deslocar } = await import("../docs/js/clock.js");

beforeEach(() => guardado.clear());

test("sem data, diasParaProva devolve null", () => {
  assert.equal(diasParaProva(), null);
});

test("sem data, limite devolve Infinity", () => {
  assert.equal(limite(), Infinity);
});

test("com data futura, diasParaProva conta os dias e limite é a manhã da prova", () => {
  const prova = deslocar(diaISO(), 10);
  cfg.definirDataDaProva(prova);
  assert.equal(diasParaProva(), 10);
  const d = new Date(limite());
  assert.equal(diaISO(d), prova);
  assert.equal(d.getHours(), cfg.HORA_PROVA);
  assert.ok(limite() > Date.now());
});

test("com data já passada, limite volta a ser Infinity", () => {
  cfg.definirDataDaProva(deslocar(diaISO(), -3));
  assert.equal(diasParaProva(), -3);
  assert.equal(limite(), Infinity);
});
