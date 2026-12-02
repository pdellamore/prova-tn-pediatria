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
const { revisar, CAIXA_MAX } = await import("../docs/js/srs.js");
const { diaISO, deslocar, limite } = await import("../docs/js/clock.js");

const H = 3600000;
beforeEach(() => guardado.clear());

test("sem data, revisar com nota 2 agenda pela caixa, sem teto", () => {
  const antes = Date.now();
  const c = revisar("a", 2);
  assert.equal(c.caixa, 1);
  assert.ok(Number.isFinite(c.proximo));
  assert.ok(c.proximo >= antes + 20 * H);
  assert.ok(c.proximo <= Date.now() + 20 * H);
});

test("a caixa mais alta agenda 168 h à frente", () => {
  let c;
  for (let i = 0; i < CAIXA_MAX; i++) c = revisar("b", 2);
  assert.equal(c.caixa, CAIXA_MAX);
  const antes = Date.now();
  c = revisar("b", 2);
  assert.equal(c.caixa, CAIXA_MAX);
  assert.ok(c.proximo >= antes + 168 * H);
  assert.ok(c.proximo <= Date.now() + 168 * H);
});

test("com data futura, o agendamento nunca passa da manhã da prova", () => {
  cfg.definirDataDaProva(deslocar(diaISO(), 2));
  let c;
  for (let i = 0; i <= CAIXA_MAX; i++) c = revisar("c", 2);
  assert.equal(c.proximo, limite());
  assert.ok(c.proximo < Date.now() + 168 * H);
});

test("com data passada, o agendamento não cai no passado", () => {
  cfg.definirDataDaProva(deslocar(diaISO(), -5));
  const antes = Date.now();
  for (const nota of [0, 1, 2]) {
    const c = revisar("d" + nota, nota);
    assert.ok(Number.isFinite(c.proximo));
    assert.ok(c.proximo > antes, `nota ${nota} caiu no passado`);
  }
});

test("a escada de intervalos só sobe: acertar de novo nunca traz o card de volta mais cedo", async () => {
  const { ESCADA_H } = await import("../docs/js/srs.js");
  for (let i = 1; i < ESCADA_H.length; i++) {
    assert.ok(ESCADA_H[i] > ESCADA_H[i - 1], `caixa ${i} (${ESCADA_H[i]} h) deve passar da ${i - 1} (${ESCADA_H[i - 1]} h)`);
  }
  assert.equal(ESCADA_H.length - 1, CAIXA_MAX);
});
