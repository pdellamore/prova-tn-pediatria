// Calculadoras das trilhas prematuro, fc e fígado. Rodar da raiz: node --test
import { test } from "node:test";
import assert from "node:assert/strict";
import * as classifica from "../docs/js/calc/classifica_prematuro.js";
import * as metas from "../docs/js/calc/metas_prematuro.js";
import * as enzimas from "../docs/js/calc/enzimas_fc.js";
import * as sal from "../docs/js/calc/sal_fc.js";
import * as corte from "../docs/js/calc/corte_fc.js";
import * as ascite from "../docs/js/calc/sodio_ascite.js";
import * as tcm from "../docs/js/calc/tcm_colestase.js";

const perto = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);
const ig = (semanas, dias = 0) => classifica.resolver({ pedido: "ig", semanas, dias }).rotulo;
const peso = (g) => classifica.resolver({ pedido: "peso", peso: g }).rotulo;

// ---------- prematuro ----------

test("IG: menos de 28 semanas é extrema, 28 a 31+6 é muito prematuro, 34 a 36+6 é tardio, 37 não é prematuro", () => {
  // O material (p. 9) chama de "muito prematuro" só 28 a 31+6; abaixo de 28 é "prematuridade extrema".
  assert.match(ig(27), /extrema/i);
  assert.match(ig(30), /muito prematuro/i);
  assert.match(ig(31, 6), /muito prematuro/i);
  assert.match(ig(32), /moderado/i);
  assert.match(ig(33, 6), /moderado/i);
  assert.match(ig(34), /tardio/i);
  assert.match(ig(36, 6), /tardio/i);
  assert.match(ig(37), /não é prematuro/i);
});

test("IG: 28 semanas já não é extrema e 27+6 ainda é", () => {
  assert.match(ig(27, 6), /extrema/i);
  assert.match(ig(28), /muito prematuro/i);
});

test("peso: 1.400 g é muito baixo peso e 980 g é extremo baixo peso", () => {
  assert.match(peso(1400), /muito baixo peso/i);
  assert.match(peso(980), /extremo baixo peso/i);
});

test("peso: 2.400 g é baixo peso; os limites 2.500, 1.500 e 1.000 g pertencem à faixa de cima", () => {
  assert.match(peso(2400), /^baixo peso/i);
  assert.match(peso(2500), /sem categoria/i);
  assert.match(peso(1500), /^baixo peso/i);
  assert.match(peso(1000), /muito baixo peso/i);
});

test("percentil: PIG < P10, AIG P10 a P90, GIG > P90", () => {
  const pct = (p) => classifica.resolver({ pedido: "percentil", percentil: p }).rotulo;
  assert.match(pct(5), /PIG/);
  assert.match(pct(10), /AIG/);
  assert.match(pct(90), /AIG/);
  assert.match(pct(95), /GIG/);
});

test("metas do prematuro: 1.200 g a 130 kcal/kg e 3,8 g/kg devolve 156 kcal e 4,56 g", () => {
  const s = metas.resolver({ peso: 1200, kcal_kg: 130, ptn_kg: 3.8, ml_kg: 160, recebida: 150 });
  perto(s.kcal, 156, 1e-6);
  perto(s.ptn, 4.56, 1e-6);
  perto(s.ml, 192, 1e-6);
});

test("metas do prematuro: compara com as faixas 115-140 kcal/kg, 3,5-4,0 g/kg e 150-180 mL/kg", () => {
  const dentro = metas.resolver({ peso: 1200, kcal_kg: 130, ptn_kg: 3.8, ml_kg: 160, recebida: 156 });
  assert.deepEqual([dentro.kcalNaFaixa, dentro.ptnNaFaixa, dentro.mlNaFaixa], [true, true, true]);
  const fora = metas.resolver({ peso: 1200, kcal_kg: 100, ptn_kg: 3, ml_kg: 200, recebida: 156 });
  assert.deepEqual([fora.kcalNaFaixa, fora.ptnNaFaixa, fora.mlNaFaixa], [false, false, false]);
  assert.deepEqual(metas.FAIXAS.kcal, [115, 140]);
  assert.deepEqual(metas.FAIXAS.ptn, [3.5, 4.0]);
  assert.deepEqual(metas.FAIXAS.ml, [150, 180]);
});

test("prescrito × administrado: déficit e percentual da prescrição, sem inventar corte de adequação", () => {
  const s = metas.resolver({ peso: 1200, kcal_kg: 130, ptn_kg: 3.8, ml_kg: 160, recebida: 117 });
  perto(s.deficit, 39, 1e-6);
  perto(s.percentual, 75, 1e-6);
  assert.match(s.detalhe, /não traz/i);
});

// ---------- fibrose cística ----------

test("enzimas acima de 10.000 U lipase/kg/dia devolvem alerta de contraindicação", () => {
  const s = enzimas.resolver({ peso: 10, lipase: 120000 });
  perto(s.dose, 12000, 1e-6);
  assert.equal(s.acima, true);
  assert.match(s.alerta, /contraindicad/i);
});

test("enzimas: exatamente 10.000 U/kg/dia não passa do teto, e o teto total é peso × 10.000", () => {
  const s = enzimas.resolver({ peso: 10, lipase: 100000 });
  assert.equal(s.acima, false);
  assert.equal(s.alerta, "");
  perto(s.teto, 100000, 1e-6);
});

test("sal na FC: 1 g de sal equivale a 17 mEq e a 25 mmol de sódio", () => {
  assert.deepEqual(sal.converterSal(1), { mEq: 17, mmol: 25 });
  assert.deepEqual(sal.converterSal(2), { mEq: 34, mmol: 50 });
});

test("sal na FC: lactente 1 a 2 mmol/kg/dia e criança de 0 a 10 anos 1 a 2,5 mEq/kg/dia", () => {
  const l = sal.resolver({ faixa: "lactente", peso: 6, dose: 1.5 });
  perto(l.sodio, 9, 1e-6);
  assert.equal(l.unidade, "mmol");
  assert.deepEqual(l.limites, [1, 2]);
  perto(l.sal, 9 / 25, 1e-6);
  const c = sal.resolver({ faixa: "crianca", peso: 20, dose: 2 });
  perto(c.sodio, 40, 1e-6);
  assert.equal(c.unidade, "mEq");
  assert.deepEqual(c.limites, [1, 2.5]);
  perto(c.sal, 40 / 17, 1e-6);
});

test("sal na FC: dose fora da faixa do material é sinalizada, e o teto de 4 mmol do lactente fica como nota", () => {
  const s = sal.resolver({ faixa: "lactente", peso: 6, dose: 3 });
  assert.equal(s.naFaixa, false);
  assert.match(s.detalhe, /4 mmol/);
  // o material admite até 4 em situações específicas: a redação não pode dizer só "fora da faixa"
  const txt = s.passos.join(" ");
  assert.match(txt, /acima de 1 a 2 mmol\/kg\/dia/);
  assert.match(txt, /até 4 mmol\/kg\/dia em clima quente, febre, diarreia ou ostomias/);
  assert.doesNotMatch(txt, /fora da faixa do material/);
});

test("sal na FC: dose abaixo do piso diz 'abaixo', nas duas unidades, e nunca 'acima'", () => {
  const l = sal.resolver({ faixa: "lactente", peso: 6, dose: 0.5 }).passos.join(" ");
  assert.match(l, /abaixo de 1 a 2 mmol\/kg\/dia/);
  assert.doesNotMatch(l, /acima/);
  const c = sal.resolver({ faixa: "crianca", peso: 20, dose: 0.5 }).passos.join(" ");
  assert.match(c, /abaixo de 1 a 2,5 mEq\/kg\/dia/);
  assert.doesNotMatch(c, /acima/);
});

test("sal na FC: criança acima de 2,5 diz 'acima'; lactente acima de 4 diz que passa também do limite das situações específicas", () => {
  const c = sal.resolver({ faixa: "crianca", peso: 20, dose: 3 }).passos.join(" ");
  assert.match(c, /acima de 1 a 2,5 mEq\/kg\/dia/);
  assert.doesNotMatch(c, /abaixo/);
  const l = sal.resolver({ faixa: "lactente", peso: 6, dose: 4.5 }).passos.join(" ");
  assert.match(l, /também acima de 4 mmol\/kg\/dia/);
  const l3 = sal.resolver({ faixa: "lactente", peso: 6, dose: 3 }).passos.join(" ");
  assert.doesNotMatch(l3, /também acima/);
  assert.equal(sal.resolver({ faixa: "lactente", peso: 6, dose: 4.5 }).naFaixa, false);
});

test("corte_fc com perfil instável devolve risco p10-25 e desnutrição < p10", () => {
  const s = corte.resolver({ perfil: "instavel" });
  assert.deepEqual(s.cortes, { riscoMin: 10, riscoMax: 25, desnutricao: 10 });
  assert.match(s.rotulo, /10 a 25/);
  assert.match(s.rotulo, /< ?p?10/);
});

test("corte_fc com perfil estável devolve risco p3-15 e desnutrição < p3", () => {
  const s = corte.resolver({ perfil: "estavel" });
  assert.deepEqual(s.cortes, { riscoMin: 3, riscoMax: 15, desnutricao: 3 });
});

test("corte_fc não elege um conjunto: os dois aparecem e o critério ESPEN/ESPGHAN vem junto", () => {
  const s = corte.resolver({ perfil: "estavel" });
  assert.equal(s.conjuntos.length, 2);
  assert.equal(s.escolhido, undefined);
  assert.ok(s.passos.some((p) => /ESPEN/.test(p) && /percentil 5/.test(p)));
  assert.match(s.detalhe, /diverg/i);
  // a tela renderiza os passos, não os conjuntos: os dois pares têm de estar neles
  for (const perfil of ["instavel", "estavel"]) {
    const txt = corte.resolver({ perfil }).passos.join(" ");
    assert.match(txt, /percentil 10 a 25/);
    assert.match(txt, /percentil 3 a 15/);
    assert.match(txt, /(percentil|desnutrição) < 10/);
    assert.match(txt, /(percentil|desnutrição) < 3/);
  }
  assert.notEqual(corte.classificar("instavel", 8), corte.classificar("estavel", 8));
  assert.notEqual(corte.classificar("instavel", 20), corte.classificar("estavel", 20));
  assert.equal(corte.meta.ambiguidade, "fc-pontos-de-corte");
});

test("corte_fc classifica o percentil pelo perfil dado: o mesmo P8 é desnutrição num perfil e risco no outro", () => {
  assert.equal(corte.classificar("instavel", 8), "Desnutrição");
  assert.equal(corte.classificar("estavel", 8), "Risco nutricional");
  assert.equal(corte.classificar("instavel", 10), "Risco nutricional");
  assert.equal(corte.classificar("instavel", 25), "Risco nutricional");
  assert.equal(corte.classificar("instavel", 26), "Acima da faixa de risco");
  assert.equal(corte.classificar("estavel", 2), "Desnutrição");
  assert.equal(corte.classificar("estavel", 3), "Risco nutricional");
  assert.equal(corte.classificar("estavel", 16), "Acima da faixa de risco");
});

// ---------- fígado ----------

test("sódio na ascite: 1 mEq = 23 mg, e 2.000 mg equivalem a 5 g de sal", () => {
  assert.equal(ascite.MG_POR_MEQ, 23);
  assert.deepEqual(ascite.ADOLESCENTE, { mg: 2000, sal: 5 });
  const s = ascite.resolver({ peso: 40, dose: 1.5 });
  perto(s.mEq, 60, 1e-6);
  perto(s.mg, 1380, 1e-6);
  assert.ok(s.passos.some((p) => p.includes("2.000") && p.includes("5 g de sal")));
});

test("sódio na ascite: dose fora de 1 a 2 mEq/kg/dia é sinalizada", () => {
  assert.equal(ascite.resolver({ peso: 40, dose: 1.5 }).naFaixa, true);
  assert.equal(ascite.resolver({ peso: 40, dose: 3 }).naFaixa, false);
});

test("TCM: fórmula 30/70 e dose de 1 a 2 mL/kg/dia, a 8,3 kcal/g", () => {
  assert.deepEqual(tcm.REF.proporcao, { tcm: 30, tcl: 70 });
  assert.deepEqual(tcm.REF.doseMlKg, [1, 2]);
  assert.deepEqual(tcm.REF.kcalPorG, { tcm: 8.3, tcl: 9 });
  const s = tcm.resolver({ peso: 5, dose: 2, gordura: 20 });
  perto(s.suplementoMl, 10, 1e-6);
  perto(s.gTcm, 6, 1e-6);
  perto(s.gTcl, 14, 1e-6);
  perto(s.kcal, 6 * 8.3 + 14 * 9, 1e-6);
  perto(s.kcalSoTcl, 180, 1e-6);
  perto(s.diferenca, 180 - (6 * 8.3 + 14 * 9), 1e-6);
});

test("TCM: o material não dá a densidade do TCM, então mL não vira kcal", () => {
  const s = tcm.resolver({ peso: 5, dose: 2, gordura: 20 });
  assert.match(s.detalhe, /não (traz|dá)/i);
  assert.equal(s.suplementoKcal, undefined);
});

// ---------- contrato comum a todas ----------

const TODAS = { classifica, metas, enzimas, sal, corte, ascite, tcm };

for (const [nome, m] of Object.entries(TODAS)) {
  test(`${nome}: gerarCaso, resolver e conferir fecham o ciclo, sem valor de enunciado com mais de 2 casas`, () => {
    for (let i = 0; i < 200; i++) {
      const caso = m.gerarCaso();
      for (const [k, v] of Object.entries(caso)) {
        if (typeof v === "number") {
          assert.ok(Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, `${nome}.${k}=${v} tem mais de 2 casas`);
        }
      }
      const sol = m.resolver(caso);
      assert.ok(Array.isArray(sol.passos) && sol.passos.length > 0);
      assert.ok(typeof sol.rotulo === "string" && typeof sol.detalhe === "string");
      const certa = m.conferir(caso, typeof m.alternativas === "function" ? m.conferir(caso, "").esperado : String(sol.esperado).replace(".", ","));
      assert.equal(certa.ok, true, `${nome}: o gabarito próprio deveria passar (${JSON.stringify(caso)})`);
      const errada = m.conferir(caso, typeof m.alternativas === "function" ? "xyz" : String(sol.esperado + 1000));
      assert.equal(errada.ok, false);
    }
  });

  test(`${nome}: o exemplo resolve e a meta aponta página do material`, () => {
    const sol = m.resolver(m.exemplo.dados);
    assert.ok(sol.passos.length > 0);
    assert.ok(m.meta.fonte.pagina > 0 && m.meta.fonte.arquivo.startsWith("TNP_"));
    assert.ok(["prematuro", "fc", "figado"].includes(m.meta.trilha));
    assert.ok(Array.isArray(m.campos) && m.campos.length > 0);
  });
}

test("as alternativas de classificação incluem a resposta certa", () => {
  for (const m of [classifica, corte]) {
    for (let i = 0; i < 100; i++) {
      const caso = m.gerarCaso();
      const alts = m.alternativas(caso);
      assert.ok(alts.includes(m.conferir(caso, "").esperado));
      assert.equal(new Set(alts).size, alts.length);
    }
  }
});
