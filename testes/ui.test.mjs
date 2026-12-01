// node --test testes/ui.test.mjs  (ou `node --test` da raiz)
import { test } from "node:test";
import assert from "node:assert/strict";
import { fonteTxt } from "../docs/js/ui.js";

test("fonteTxt escreve conforme o tipo da fonte", () => {
  assert.equal(fonteTxt({ tipo: "slide", arquivo: "TNP_Prematuro", pagina: 9 }), "TNP_Prematuro · slide 9");
  assert.equal(fonteTxt({ tipo: "artigo", arquivo: "TNP_Artigo_PC", pagina: 7 }), "TNP_Artigo_PC · artigo p. 7");
  assert.equal(fonteTxt({ tipo: "exercicio", arquivo: "TNP_Exercicio_Cetogenica", pagina: 1 }), "TNP_Exercicio_Cetogenica · exercício");
});

test("fonteTxt não afirma 'slide' quando o tipo falta", () => {
  assert.equal(fonteTxt({ arquivo: "X", pagina: 3 }), "X · p. 3");
  assert.equal(fonteTxt(null), "");
});
