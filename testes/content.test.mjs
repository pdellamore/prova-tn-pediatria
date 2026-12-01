// node --test testes/content.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";

// content.js não toca em localStorage, mas o padrão do projeto é instalar o mock.
const guardado = new Map();
globalThis.localStorage = {
  getItem: (k) => (guardado.has(k) ? guardado.get(k) : null),
  setItem: (k, v) => void guardado.set(k, String(v)),
  removeItem: (k) => void guardado.delete(k),
};

const { etapaAtual, etapaPorId } = await import("../docs/js/content.js");

const c = {
  etapas: [
    { id: "e1", modulos: ["A1", "A2"], missoes: [] },
    { id: "e2", modulos: ["B1"], missoes: [{ tipo: "chefao", id: "chefao-b" }] },
    { id: "e3", modulos: ["C1"], missoes: [] },
  ],
};
const feitas = (...ids) => ({ licoes: Object.fromEntries(ids.map((i) => [i, { concluida: true }])) });

test("etapaAtual devolve a primeira etapa com lição pendente", () => {
  assert.equal(etapaAtual(c, feitas()).id, "e1");
  assert.equal(etapaAtual(c, feitas("A1")).id, "e1");
  assert.equal(etapaAtual(c, feitas("A1", "A2")).id, "e2");
});

test("etapaAtual ignora missões: etapa só com chefão pendente não segura a sugestão", () => {
  // e2 tem lições concluídas e um chefão por fazer; a sugestão segue para e3.
  const estado = { ...feitas("A1", "A2", "B1"), chefoes: {}, missoes: {} };
  assert.equal(etapaAtual(c, estado).id, "e3");
});

test("com todas as lições concluídas, etapaAtual devolve a última etapa", () => {
  assert.equal(etapaAtual(c, feitas("A1", "A2", "B1", "C1")).id, "e3");
});

test("etapaPorId devolve null para id que não existe", () => {
  assert.equal(etapaPorId(c, "e2").id, "e2");
  assert.equal(etapaPorId(c, "nao-existe"), null);
});
