/* Proporção cetogênica. Faz só o que a DEFINIÇÃO da proporção permite
   (Neuropediatria p. 19): 4:1 = 4 g de gordura para cada 1 g de proteína +
   carboidratos combinados.
   LACUNA (cetogenica-lacuna-freeman): o exercício pede o VET por Freeman
   (1994) e as unidades calóricas, e nenhum dos sete arquivos do material traz
   a equação nem o método. Esta calculadora NÃO os inventa: por isso parte dos
   gramas de proteína + carboidrato, e não de um VET em kcal (converter kcal em
   gramas exigiria os kcal/g do método, que o material não traz para isso). */
import { n, sorteio, confereNumero } from "./_n.js";

export const meta = {
  id: "cetogenica",
  trilha: "neuro",
  prioridade: "I",
  titulo: "Proporção cetogênica",
  descricao: "Dada a proporção (4:1, 3:1, 2:1) e os gramas de proteína + carboidrato, quanta gordura, e a divisão pelas refeições.",
  fonte: { tipo: "slide", arquivo: "TNP_Neuropediatria", pagina: 19 },
  ambiguidade: "cetogenica-lacuna-freeman",
};

export const campos = [
  {
    id: "proporcao",
    rot: "Proporção (gordura : proteína + carboidrato)",
    tipo: "select",
    opcoes: [["4", "4:1"], ["3", "3:1"], ["2", "2:1"]],
  },
  { id: "ptn_cho", rot: "Proteína + carboidrato do dia (g)", passo: "0.1" },
  { id: "refeicoes", rot: "Refeições isocalóricas no dia" },
];

export const exemplo = {
  dados: { proporcao: "4", ptn_cho: 50, refeicoes: 4 },
  nota: "A calculadora não parte do VET: o material não traz a equação de Freeman nem o método das unidades calóricas que o exercício pede.",
};

export function resolver({ proporcao, ptn_cho, refeicoes }) {
  const r = Number(proporcao);
  const pc = Number(ptn_cho);
  const k = Number(refeicoes);
  const gordura = r * pc;
  const total = gordura + pc;
  return {
    proporcao: r,
    gordura,
    ptn_cho: pc,
    total,
    porRefeicao: { gordura: gordura / k, ptn_cho: pc / k, total: total / k },
    esperado: gordura,
    passos: [
      `Proporção ${r}:1 significa ${r} g de gordura para cada 1 g de proteína + carboidratos combinados.`,
      `Gordura = ${r} × ${n(pc, 1)} g = <b>${n(gordura, 1)} g</b>.`,
      `Total de gordura + proteína + carboidrato = ${n(gordura, 1)} + ${n(pc, 1)} = ${n(total, 1)} g.`,
      `Em ${n(k, 0)} refeições isocalóricas: ${n(gordura / k, 1)} g de gordura e ${n(pc / k, 1)} g de proteína + carboidrato em cada.`,
    ],
    rotulo: `${n(gordura, 1)} g de gordura`,
    detalhe: "Só a definição da proporção. O cálculo do VET e das unidades calóricas que o exercício pede não está no material e não foi feito aqui (veja a caixa de lacuna).",
  };
}

export function gerarCaso() {
  return { proporcao: ["4", "3", "2"][sorteio(0, 2)], ptn_cho: sorteio(20, 80, 5), refeicoes: sorteio(3, 5) };
}

export function conferir(caso, resposta) {
  const sol = resolver(caso);
  return { ok: confereNumero(sol.esperado, resposta, 0.1), esperado: `${n(sol.esperado, 1)} g de gordura`, solucao: sol };
}
