// node --test testes/atencao.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { ondeAparece } = await import("../docs/js/screens/atencao.js");

test("ondeAparece junta questões, cards, V/F, números, casos e blocos de lição", () => {
  const c = {
    questoes: [{ ambiguidade: "a1", modulo: "M1" }],
    flashcards: [{ ambiguidade: "a2", modulo: "M2" }],
    vf: [{ ambiguidade: "a3", modulo: "M3" }],
    numeros: [{ ambiguidade: "a4", modulo: "M4" }],
    casos: [{ ambiguidades: ["a5"], modulo: "M5" }],
  };
  const licoes = [{ id: "M6", blocos: [{ ambiguidade: "a6" }, { ambiguidade: null }] }];
  const m = ondeAparece(c, licoes);
  for (const [id, mod] of [["a1", "M1"], ["a2", "M2"], ["a3", "M3"], ["a4", "M4"], ["a5", "M5"], ["a6", "M6"]]) {
    assert.deepEqual([...m.get(id)], [mod], id);
  }
});
