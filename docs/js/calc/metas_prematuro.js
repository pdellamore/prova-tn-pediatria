/* Metas do prematuro em nutrição enteral de crescimento: energia, proteína e
   volume por kg, a oferta do dia e a comparação prescrito × recebido.
   Fontes: aula de Prematuro p. 28 (metas) e p. 31 (prescrito × administrado). */
import { n, sorteio, confereNumero } from "./_n.js";

export const FAIXAS = { kcal: [115, 140], ptn: [3.5, 4.0], ml: [150, 180] };

export const meta = {
  id: "metas_prematuro",
  trilha: "prematuro",
  prioridade: "E",
  titulo: "Metas do prematuro: oferta do dia",
  descricao: "kcal/kg, g de proteína/kg e mL/kg viram a oferta do dia, comparada com as faixas do slide e com o que o bebê recebeu.",
  fonte: { tipo: "slide", arquivo: "TNP_Prematuro", pagina: 28 },
};

export const campos = [
  { id: "peso", rot: "Peso atual (g)", passo: "1" },
  { id: "kcal_kg", rot: "Energia prescrita (kcal/kg/dia)", passo: "1" },
  { id: "ptn_kg", rot: "Proteína prescrita (g/kg/dia)", passo: "0.1" },
  { id: "ml_kg", rot: "Volume prescrito (mL/kg/dia)", passo: "1" },
  { id: "recebida", rot: "Energia efetivamente recebida (kcal/dia)", passo: "1" },
  {
    id: "pedido",
    rot: "Valor pedido (só na prática)",
    tipo: "select",
    opcoes: [
      ["kcal", "Energia do dia (kcal)"],
      ["ptn", "Proteína do dia (g)"],
      ["ml", "Volume do dia (mL)"],
    ],
  },
];

export const exemplo = {
  dados: { peso: 1200, kcal_kg: 130, ptn_kg: 3.8, ml_kg: 160, recebida: 117, pedido: "kcal" },
  nota: "Os valores do exemplo são ilustrativos: o slide dá só as faixas de referência.",
};

const dentro = (v, [a, b]) => v >= a && v <= b;

export function resolver(e) {
  const kg = Number(e.peso) / 1000;
  const kcal = kg * Number(e.kcal_kg);
  const ptn = kg * Number(e.ptn_kg);
  const ml = kg * Number(e.ml_kg);
  const recebida = Number(e.recebida);
  const temRecebida = Number.isFinite(recebida) && e.recebida !== undefined && e.recebida !== "";
  const kcalNaFaixa = dentro(Number(e.kcal_kg), FAIXAS.kcal);
  const ptnNaFaixa = dentro(Number(e.ptn_kg), FAIXAS.ptn);
  const mlNaFaixa = dentro(Number(e.ml_kg), FAIXAS.ml);
  const marca = (ok) => (ok ? "dentro da faixa" : "fora da faixa");
  const passos = [
    `Peso: ${n(Number(e.peso), 0)} g = ${n(kg, 3)} kg.`,
    `Energia: ${n(kg, 3)} × ${n(Number(e.kcal_kg), 0)} = <b>${n(kcal, 2)} kcal/dia</b> (referência 115 a 140 kcal/kg/dia: ${marca(kcalNaFaixa)}).`,
    `Proteína: ${n(kg, 3)} × ${n(Number(e.ptn_kg), 1)} = <b>${n(ptn, 2)} g/dia</b> (referência 3,5 a 4,0 g/kg/dia: ${marca(ptnNaFaixa)}).`,
    `Volume: ${n(kg, 3)} × ${n(Number(e.ml_kg), 0)} = <b>${n(ml, 2)} mL/dia</b> (referência 150 a 180 mL/kg/dia: ${marca(mlNaFaixa)}).`,
  ];
  const saida = { kcal, ptn, ml, kcalNaFaixa, ptnNaFaixa, mlNaFaixa };
  if (temRecebida) {
    saida.deficit = kcal - recebida;
    saida.percentual = (recebida / kcal) * 100;
    passos.push(
      `Prescrito × recebido: ${n(kcal, 2)} − ${n(recebida, 0)} = ${n(saida.deficit, 2)} kcal de diferença; recebeu ${n(saida.percentual, 1)}% do prescrito.`,
    );
  }
  const alvo = { kcal, ptn, ml }[e.pedido] ?? kcal;
  return {
    ...saida,
    esperado: Math.round(alvo * 100) / 100,
    passos,
    rotulo: `${n(kcal, 2)} kcal · ${n(ptn, 2)} g de proteína · ${n(ml, 2)} mL por dia`,
    detalhe:
      "O slide traz as faixas para a fase de crescimento e avisa que não se extrapolam à fase aguda ou à nutrição parenteral. Ele pergunta se a oferta atingiu a meta, mas não traz um percentual mínimo de adequação; a conta mostra a diferença sem julgá-la.",
  };
}

export function gerarCaso() {
  const peso = sorteio(700, 2500, 50);
  const kcal_kg = sorteio(115, 140, 5);
  return {
    peso,
    kcal_kg,
    ptn_kg: sorteio(3.5, 4, 0.1),
    ml_kg: sorteio(150, 180, 10),
    recebida: Math.round(((peso / 1000) * kcal_kg * sorteio(60, 100, 5)) / 100),
    pedido: ["kcal", "ptn", "ml"][sorteio(0, 2)],
  };
}

const UNIDADE = { kcal: "kcal/dia", ptn: "g/dia", ml: "mL/dia" };
const TOLERANCIA = { kcal: 0.5, ptn: 0.02, ml: 0.5 };

export function conferir(caso, resposta) {
  const sol = resolver(caso);
  return { ok: confereNumero(sol.esperado, resposta, TOLERANCIA[caso.pedido]), esperado: `${n(sol.esperado, 2)} ${UNIDADE[caso.pedido]}`, solucao: sol };
}
