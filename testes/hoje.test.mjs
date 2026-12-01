// node --test testes/hoje.test.mjs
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
const { diaISO, deslocar } = await import("../docs/js/clock.js");
const { etapaEscolhida, ritmoSugerido } = await import("../docs/js/screens/hoje.js");

beforeEach(() => guardado.clear());

// Dados de teste só para exercitar a lógica; não são conteúdo de disciplina.
const c = {
  etapas: [
    { id: "e1", modulos: ["A1", "A2"] },
    { id: "e2", modulos: ["B1"] },
    { id: "e3", modulos: ["C1"] },
    { id: "e4", modulos: ["D1"] },
  ],
};
const feitas = (...ids) => ({ licoes: Object.fromEntries(ids.map((i) => [i, { concluida: true }])), prefs: {} });

test("etapaEscolhida respeita prefs.etapaManual quando o id existe", () => {
  const e = { ...feitas(), prefs: { etapaManual: "e3" } };
  assert.equal(etapaEscolhida(c, e).id, "e3");
});

test("etapaEscolhida cai na etapa atual quando o id não existe mais", () => {
  const e = { ...feitas("A1", "A2"), prefs: { etapaManual: "etapa-apagada" } };
  assert.equal(etapaEscolhida(c, e).id, "e2");
});

test("etapaEscolhida cai na etapa atual quando o estado volta vazio", () => {
  assert.equal(etapaEscolhida(c, {}).id, "e1");
  assert.equal(etapaEscolhida(c, undefined).id, "e1");
  assert.equal(etapaEscolhida(c, null).id, "e1");
});

test("etapaEscolhida devolve a última etapa quando todas as lições estão feitas", () => {
  assert.equal(etapaEscolhida(c, feitas("A1", "A2", "B1", "C1", "D1")).id, "e4");
});

test("ritmoSugerido devolve null sem data", () => {
  assert.equal(ritmoSugerido(c, feitas()), null);
});

test("ritmoSugerido com 3 etapas restantes e 12 dias diz uma a cada 4 dias", () => {
  cfg.definirDataDaProva(deslocar(diaISO(), 12));
  const r = ritmoSugerido(c, feitas("A1", "A2"));
  assert.equal(r.etapas, 3);
  assert.equal(r.dias, 12);
  assert.match(r.texto, /uma a cada 4 dias/);
});

test("ritmoSugerido não divide por zero quando a prova é hoje", () => {
  cfg.definirDataDaProva(diaISO());
  const r = ritmoSugerido(c, feitas());
  assert.equal(r.dias, 0);
  assert.equal(r.etapas, 4);
  assert.ok(Number.isFinite(r.etapas) && !/Infinity|NaN/.test(r.texto));
});

test("ritmoSugerido não quebra com a data vencida nem com tudo feito", () => {
  cfg.definirDataDaProva(deslocar(diaISO(), -3));
  assert.ok(!/Infinity|NaN/.test(ritmoSugerido(c, feitas()).texto));
  cfg.definirDataDaProva(deslocar(diaISO(), 5));
  const r = ritmoSugerido(c, feitas("A1", "A2", "B1", "C1", "D1"));
  assert.equal(r.etapas, 0);
  assert.ok(!/Infinity|NaN/.test(r.texto));
});
