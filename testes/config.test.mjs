// node --test testes/config.test.mjs
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";

// Em Node não existe localStorage: instala um de mentira, só com o que os módulos usam.
const guardado = new Map();
globalThis.localStorage = {
  getItem: (k) => (guardado.has(k) ? guardado.get(k) : null),
  setItem: (k, v) => void guardado.set(k, String(v)),
  removeItem: (k) => void guardado.delete(k),
};

const cfg = await import("../docs/js/config.js");

beforeEach(() => guardado.clear());

test("sem data escolhida, dataDaProva devolve null e temData é false", () => {
  assert.equal(cfg.PROVA_PADRAO, null);
  assert.equal(cfg.dataDaProva(), null);
  assert.equal(cfg.temData(), false);
});

test("definirDataDaProva aceita AAAA-MM-DD e passa a valer", () => {
  assert.equal(cfg.definirDataDaProva("2027-03-15"), true);
  assert.equal(cfg.dataDaProva(), "2027-03-15");
  assert.equal(cfg.temData(), true);
  assert.equal(guardado.get("tnp:prova"), "2027-03-15");
});

test("definirDataDaProva recusa texto que não é data e devolve false", () => {
  assert.equal(cfg.definirDataDaProva("amanhã"), false);
  assert.equal(cfg.definirDataDaProva("15/03/2027"), false);
  assert.equal(cfg.dataDaProva(), null);
  assert.equal(cfg.temData(), false);
});

test("limparDataDaProva volta ao estado sem data", () => {
  cfg.definirDataDaProva("2027-03-15");
  cfg.limparDataDaProva();
  assert.equal(cfg.dataDaProva(), null);
  assert.equal(cfg.temData(), false);
});

test("TRILHAS tem os quatro ids prematuro, neuro, fc e figado", () => {
  assert.deepEqual(cfg.TRILHAS.map((t) => t.id), ["prematuro", "neuro", "fc", "figado"]);
  assert.equal(cfg.APP, "tnp");
  assert.equal(cfg.TRILHA_PADRAO, "prematuro");
  assert.equal(cfg.nomeTrilha("fc"), "Fibrose cística");
});

test("trilhaPorId devolve a primeira trilha para id desconhecido", () => {
  assert.equal(cfg.trilhaPorId("neuro").id, "neuro");
  assert.equal(cfg.trilhaPorId("inexistente").id, "prematuro");
});

// Sem armazenamento (aba privada, dados bloqueados): os módulos envolvem o acesso em try/catch.
test("sem armazenamento, dataDaProva devolve null em vez de lançar", () => {
  const original = globalThis.localStorage;
  globalThis.localStorage = { ...original, getItem: () => { throw new Error("bloqueado"); } };
  try {
    assert.equal(cfg.dataDaProva(), null);
    assert.equal(cfg.temData(), false);
  } finally {
    globalThis.localStorage = original;
  }
});

test("sem armazenamento, definirDataDaProva devolve false em vez de lançar", () => {
  const original = globalThis.localStorage;
  globalThis.localStorage = { ...original, setItem: () => { throw new Error("cheio"); } };
  try {
    assert.equal(cfg.definirDataDaProva("2027-03-15"), false);
  } finally {
    globalThis.localStorage = original;
  }
});
