// Calculadoras da trilha neuro. Rodar da raiz: node --test
import { test } from "node:test";
import assert from "node:assert/strict";
import * as estatura from "../docs/js/calc/estatura_pc.js";
import * as energia from "../docs/js/calc/energia_pc.js";
import * as schofield from "../docs/js/calc/schofield.js";
import * as cetogenica from "../docs/js/calc/cetogenica.js";

const perto = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);

test("Stevenson pela altura do joelho: AJ 30 cm devolve 2,69*30+24,2 = 104,9 cm", () => {
  const s = estatura.resolver({ medida: "joelho", valor: 30 });
  perto(s.valor, 104.9, 1e-6);
  assert.match(s.rotulo, /104,9/);
});

test("Stevenson pela tíbia e pelo braço usam 3,26*CT+30,8 e 4,35*CB+21,8", () => {
  perto(estatura.resolver({ medida: "tibia", valor: 30 }).valor, 3.26 * 30 + 30.8, 1e-6);
  perto(estatura.resolver({ medida: "braco", valor: 20 }).valor, 4.35 * 20 + 21.8, 1e-6);
});

test("Stevenson não soma o 1,1/1,4/1,7 que o slide traz depois da constante", () => {
  // o slide não diz o que esse termo é; a conta não o inclui e a solução o menciona
  const s = estatura.resolver({ medida: "tibia", valor: 30 });
  perto(s.valor, 128.6, 1e-6);
  assert.ok(s.passos.some((p) => p.includes("1,4")));
});

test("Stevenson mostra os dois resultados, sem o termo e com o termo, e não elege nenhum", () => {
  const s = estatura.resolver({ medida: "joelho", valor: 30 });
  perto(s.semTermo, 104.9, 1e-6);
  perto(s.comTermo, 106, 1e-6);
  const txt = s.passos.join(" ");
  assert.match(txt, /104,9 cm/);
  assert.match(txt, /106 cm/);
  assert.equal(s.escolhido, undefined);
  perto(estatura.resolver({ medida: "tibia", valor: 30 }).comTermo, 130, 1e-6);
  perto(estatura.resolver({ medida: "braco", valor: 20 }).comTermo, 4.35 * 20 + 21.8 + 1.7, 1e-6);
  // as duas respostas são aceitas na prática
  const caso = { medida: "joelho", valor: 30 };
  assert.equal(estatura.conferir(caso, "104,9").ok, true);
  assert.equal(estatura.conferir(caso, "106").ok, true);
  assert.equal(estatura.conferir(caso, "110").ok, false);
});

test("energia pela altura devolve 15, 14 e 11 kcal/cm conforme a marcha", () => {
  assert.equal(energia.energiaPelaAltura(100, "deambula").kcal, 1500);
  assert.equal(energia.energiaPelaAltura(100, "deambula_disfuncao").kcal, 1400);
  assert.equal(energia.energiaPelaAltura(100, "nao_deambula").kcal, 1100);
});

const entrada = { dri: 1000, altura: 100, marcha: "nao_deambula", area: 0.8, taxa: 2, tonus: "0.9", atividade: "1.1", ganho: 10 };

test("Krick multiplica tônus e fator atividade e soma 5 kcal por grama de ganho", () => {
  // BRM = 0,8 * 2 * 24 = 38,4 ; 38,4*0,9*1,1 = 38,016 ; + 5*10 = 88,016
  const k = energia.krick({ area: 0.8, taxa: 2, tonus: 0.9, atividade: 1.1, ganho: 10 });
  perto(k.brm, 38.4, 1e-9);
  perto(k.kcal, 38.4 * 0.9 * 1.1 + 50, 1e-9);
});

test("energia_pc devolve os quatro métodos de uma vez, e não escolhe nenhum", () => {
  const s = energia.resolver(entrada);
  assert.equal(s.metodos.length, 4);
  assert.deepEqual(
    s.metodos.map((m) => m.id),
    ["dri", "altura", "net", "krick"],
  );
  perto(s.metodos[0].kcal, 1100);
  perto(s.metodos[1].kcal, 1100);
  assert.deepEqual([s.metodos[2].min, s.metodos[2].max], [500, 700]);
  // nenhum vencedor: nem campo de escolha, nem texto de recomendação
  assert.equal(s.escolhido, undefined);
  assert.equal(s.recomendado, undefined);
  assert.match(s.detalhe, /não diz qual/i);
});

test("schofield menina 10-18 usa (0,056*peso + 2,898)*1000", () => {
  const s = schofield.resolver({ sexo: "F", peso: 40, altura: 150, idade: 12 });
  perto(s.schofield, (0.056 * 40 + 2.898) * 1000, 1e-6);
});

test("schofield menino 10-18 usa (0,074*peso + 2,754)*1000", () => {
  const s = schofield.resolver({ sexo: "M", peso: 40, altura: 150, idade: 12 });
  perto(s.schofield, (0.074 * 40 + 2.754) * 1000, 1e-6);
});

test("schofield não rotula o resultado como kcal: o slide não informa a unidade", () => {
  const s = schofield.resolver({ sexo: "F", peso: 40, altura: 150, idade: 12 });
  assert.doesNotMatch(s.rotulo, /kcal/i);
  assert.match(s.detalhe, /não informa a unidade/);
  // o número da Schofield nunca vem colado a uma unidade; o "kcal/dia" só acompanha o Romano
  const trechoSchofield = s.passos.find((p) => p.includes("Schofield"));
  assert.doesNotMatch(trechoSchofield, /kcal/i);
  const detalheSchofield = s.detalhe.split("TMB × 1,1")[0];
  assert.doesNotMatch(detalheSchofield, /kcal/i);
  assert.ok(s.passos.some((p) => p.includes("<b>") && /kcal\/dia/.test(p)), "o kcal/dia do Romano continua");
});

test("schofield fora de 10-18 anos não aplica a equação", () => {
  const s = schofield.resolver({ sexo: "F", peso: 20, altura: 110, idade: 6 });
  assert.equal(s.schofield, null);
  assert.match(s.detalhe, /10.?18/);
});

test("TMB de Romano e × 1,1 (kcal/dia)", () => {
  const f = schofield.resolver({ sexo: "F", peso: 40, altura: 150, idade: 12 });
  perto(f.tmb, 65.1 + 9.56 * 40 + 1.85 * 150 - 4.676 * 12, 1e-9);
  perto(f.romano, f.tmb * 1.1, 1e-9);
  const m = schofield.resolver({ sexo: "M", peso: 40, altura: 150, idade: 12 });
  perto(m.tmb, 66.5 + 13.75 * 40 + 5.003 * 150 - 6.775 * 12, 1e-9);
});

test("proporção 4:1 reparte em gordura e proteína+carboidrato", () => {
  const s = cetogenica.resolver({ proporcao: "4", ptn_cho: 50, refeicoes: 4 });
  assert.equal(s.gordura, 200);
  assert.equal(s.total, 250);
  assert.equal(s.porRefeicao.gordura, 50);
  assert.equal(s.porRefeicao.ptn_cho, 12.5);
  assert.equal(cetogenica.resolver({ proporcao: "3", ptn_cho: 30, refeicoes: 3 }).gordura, 90);
  assert.equal(cetogenica.resolver({ proporcao: "2", ptn_cho: 30, refeicoes: 3 }).gordura, 60);
});

test("cetogenica não expõe VET por Freeman nem unidade calórica (lacuna §7.7)", () => {
  const s = cetogenica.resolver({ proporcao: "4", ptn_cho: 50, refeicoes: 4 });
  const chaves = JSON.stringify(Object.keys(s)).toLowerCase();
  for (const proibido of ["freeman", "vet", "unidade", "kcal"]) assert.ok(!chaves.includes(proibido), proibido);
  assert.deepEqual(Object.keys(cetogenica).filter((k) => /freeman|unidade|vet/i.test(k)), []);
  assert.equal(cetogenica.meta.ambiguidade, "cetogenica-lacuna-freeman");
});

test("cetogenica: texto sem Freeman nem fator kcal/g, e esperado é exatamente r × (ptn+cho)", () => {
  for (const proporcao of ["4", "3", "2"]) {
    for (const ptn_cho of [20, 37.5, 80]) {
      const s = cetogenica.resolver({ proporcao, ptn_cho, refeicoes: 3 });
      const texto = [...s.passos, s.detalhe, s.rotulo].join(" ");
      assert.doesNotMatch(texto, /freeman/i);
      assert.doesNotMatch(texto, /kcal\/g|\b9\s*kcal|\b4\s*kcal|× *9\b|× *4\b(?!:)/i);
      assert.match(s.detalhe, /não está no material e não foi feito aqui/);
      assert.equal(s.esperado, Number(proporcao) * ptn_cho);
    }
  }
});

for (const [nome, mod] of Object.entries({ estatura, energia, schofield, cetogenica })) {
  test(`${nome}: meta, exemplo e gerarCaso/conferir fecham o circuito`, () => {
    assert.equal(mod.meta.trilha, "neuro");
    assert.ok(mod.meta.titulo && mod.meta.fonte?.pagina);
    mod.resolver(mod.exemplo.dados); // não lança
    for (let i = 0; i < 50; i++) {
      const caso = mod.gerarCaso();
      const sol = mod.resolver(caso);
      assert.equal(mod.conferir(caso, String(sol.esperado).replace(".", ",")).ok, true);
      assert.equal(mod.conferir(caso, "9999999").ok, false);
    }
  });
}

test("enunciados sorteados não vazam ruído de ponto flutuante: no máximo duas casas", () => {
  for (const [nome, mod] of Object.entries({ estatura, energia, schofield, cetogenica })) {
    for (let i = 0; i < 500; i++) {
      for (const [campo, v] of Object.entries(mod.gerarCaso())) {
        if (typeof v !== "number") continue;
        const casas = (String(v).split(".")[1] || "").length;
        assert.ok(casas <= 2, `${nome}.${campo} = ${v}`);
      }
    }
  }
});
