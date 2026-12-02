// node --test testes/ui.test.mjs  (ou `node --test` da raiz)
import { test } from "node:test";
import assert from "node:assert/strict";
import { fonteTxt, atencoesDoCaso } from "../docs/js/ui.js";

test("fonteTxt escreve conforme o tipo da fonte", () => {
  assert.equal(fonteTxt({ tipo: "slide", arquivo: "TNP_Prematuro", pagina: 9 }), "TNP_Prematuro · slide 9");
  assert.equal(fonteTxt({ tipo: "artigo", arquivo: "TNP_Artigo_PC", pagina: 7 }), "TNP_Artigo_PC · artigo p. 7");
  assert.equal(fonteTxt({ tipo: "exercicio", arquivo: "TNP_Exercicio_Cetogenica", pagina: 1 }), "TNP_Exercicio_Cetogenica · exercício");
});

test("fonteTxt não afirma 'slide' quando o tipo falta", () => {
  assert.equal(fonteTxt({ arquivo: "X", pagina: 3 }), "X · p. 3");
  assert.equal(fonteTxt(null), "");
});

test("fonteTxt escreve lista de páginas com 'e' antes da última", () => {
  assert.equal(fonteTxt({ tipo: "slide", arquivo: "TNP_Prematuro", pagina: [42, 43, 47] }), "TNP_Prematuro · slides 42, 43 e 47");
  assert.equal(fonteTxt({ tipo: "slide", arquivo: "TNP_Prematuro", pagina: [52, 53] }), "TNP_Prematuro · slides 52 e 53");
  assert.equal(fonteTxt({ tipo: "artigo", arquivo: "TNP_Artigo_PC", pagina: [6, 7, 8] }), "TNP_Artigo_PC · artigo pp. 6, 7 e 8");
  assert.equal(fonteTxt({ tipo: "artigo", arquivo: "TNP_Artigo_PC", pagina: [6, 7] }), "TNP_Artigo_PC · artigo pp. 6 e 7");
  assert.equal(fonteTxt({ tipo: "exercicio", arquivo: "TNP_Exercicio_Cetogenica", pagina: [1] }), "TNP_Exercicio_Cetogenica · exercício");
});

test("fonteTxt com lista de uma só página escreve como inteiro", () => {
  assert.equal(fonteTxt({ tipo: "slide", arquivo: "X", pagina: [9] }), "X · slide 9");
  assert.equal(fonteTxt({ tipo: "artigo", arquivo: "Y", pagina: [7] }), "Y · artigo p. 7");
  assert.equal(fonteTxt({ arquivo: "X", pagina: [3, 4] }), "X · pp. 3 e 4");
});

test("atencoesDoCaso desenha uma caixa de atenção por ambiguidade do caso", () => {
  const amb = { a: { resumo: "R-A", lados: ["lado 1"], fontes: [] }, b: { resumo: "R-B", lados: [], fontes: [] } };
  const html = atencoesDoCaso({ ambiguidades: ["a", "b"] }, amb);
  assert.equal(html.match(/class="atencao"/g).length, 2);
  assert.ok(html.includes("R-A") && html.includes("R-B"));
  assert.equal(atencoesDoCaso({}, amb), "");
  assert.equal(atencoesDoCaso({ ambiguidades: ["x"] }, amb), "");
});
