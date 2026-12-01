/* Energia na paralisia cerebral. O material traz QUATRO caminhos e não diz
   qual usar (ponto de atenção pc-energia-metodos): esta calculadora mostra os
   quatro lado a lado e não elege nenhum.
   Fontes: aula de PC p. 39 (DRI × 1,1), p. 41 (altura), p. 42 (50 a 70% das
   NET); artigo, tabela II, p. 7 (Krick, altura e DRI × 1,1). */
import { n, sorteio, confereNumero } from "./_n.js";

const KCAL_POR_CM = { deambula: 15, deambula_disfuncao: 14, nao_deambula: 11 };
const NOME_MARCHA = {
  deambula: "deambula, sem disfunção motora",
  deambula_disfuncao: "deambula, com disfunção motora",
  nao_deambula: "não deambula",
};

export const meta = {
  id: "energia_pc",
  trilha: "neuro",
  prioridade: "E",
  titulo: "Energia na paralisia cerebral: os quatro métodos",
  descricao: "DRI × 1,1, altura × 15/14/11 kcal, 50 a 70% das NET e Krick, lado a lado. O material não diz qual usar.",
  fonte: { tipo: "slide", arquivo: "TNP_Paralisia_Cerebral", pagina: 41 },
  ambiguidade: "pc-energia-metodos",
};

export const campos = [
  { id: "dri", rot: "DRI (NET) de criança saudável da mesma idade (kcal/dia)" },
  { id: "altura", rot: "Altura (cm)", passo: "0.1" },
  {
    id: "marcha",
    rot: "Marcha",
    tipo: "select",
    opcoes: [
      ["deambula", "Deambula, sem disfunção motora (15 kcal/cm)"],
      ["deambula_disfuncao", "Deambula, com disfunção motora (14 kcal/cm)"],
      ["nao_deambula", "Não deambula (11 kcal/cm)"],
    ],
  },
  { id: "area", rot: "Krick: área da superfície corporal (m²)", passo: "0.01" },
  { id: "taxa", rot: "Krick: taxa metabólica padrão (kcal/m²/h)", passo: "0.1" },
  {
    id: "tonus",
    rot: "Krick: tônus muscular",
    tipo: "select",
    opcoes: [
      ["0.9", "Diminuído (0,9)"],
      ["1", "Normal (1,0)"],
      ["1.1", "Aumentado (1,1)"],
    ],
  },
  {
    id: "atividade",
    rot: "Krick: fator atividade",
    tipo: "select",
    opcoes: [
      ["1.1", "Acamado (1,1)"],
      ["1.2", "Cadeira de rodas ou rastejar (1,2)"],
      ["1.3", "Deambula (1,3)"],
    ],
  },
  { id: "ganho", rot: "Krick: ganho de peso desejado (g)" },
  {
    id: "pedido",
    rot: "Método pedido (só na prática)",
    tipo: "select",
    opcoes: [
      ["dri", "DRI × 1,1"],
      ["altura", "Altura × kcal/cm"],
      ["krick", "Krick"],
    ],
  },
];

export const exemplo = {
  dados: { dri: 1000, altura: 100, marcha: "nao_deambula", area: 0.8, taxa: 2, tonus: "0.9", atividade: "1.1", ganho: 10, pedido: "altura" },
  nota: "Os números do exemplo são ilustrativos: o material não traz valores de DRI, área ou taxa metabólica para esta conta.",
};

export function energiaPelaAltura(altura, marcha) {
  const fator = KCAL_POR_CM[marcha];
  return { fator, kcal: Number(altura) * fator };
}

export function krick({ area, taxa, tonus, atividade, ganho }) {
  const brm = Number(area) * Number(taxa) * 24;
  const crescimento = 5 * Number(ganho);
  return { brm, crescimento, kcal: brm * Number(tonus) * Number(atividade) + crescimento };
}

export function resolver(e) {
  const dri = Number(e.dri);
  const alt = energiaPelaAltura(e.altura, e.marcha);
  const k = krick(e);
  const metodos = [
    { id: "dri", nome: "DRI × 1,1", kcal: dri * 1.1, fonte: "aula p. 39 (o artigo, tabela II, p. 7, escreve \"gasto energético basal × 1,1\", não DRI)" },
    { id: "altura", nome: `Altura × ${alt.fator} kcal/cm`, kcal: alt.kcal, fonte: "aula p. 41; artigo, tabela II, p. 7" },
    { id: "net", nome: "50 a 70% das NET", min: dri * 0.5, max: dri * 0.7, fonte: "aula p. 42 (PC grave, cadeira de rodas e/ou gastrostomia)" },
    { id: "krick", nome: "Krick", kcal: k.kcal, fonte: "artigo, tabela II, p. 7" },
  ];
  const pedido = metodos.find((m) => m.id === (e.pedido || "altura")) || metodos[1];
  const valorDe = (m) => (m.kcal !== undefined ? `${n(m.kcal, 0)} kcal/dia` : `${n(m.min, 0)} a ${n(m.max, 0)} kcal/dia`);
  return {
    metodos,
    esperado: Math.round(pedido.kcal * 10) / 10,
    passos: [
      `DRI × 1,1: ${n(dri, 0)} × 1,1 = <b>${valorDe(metodos[0])}</b>.`,
      `Altura (${NOME_MARCHA[e.marcha]}): ${n(Number(e.altura), 1)} × ${alt.fator} = <b>${valorDe(metodos[1])}</b>.`,
      `50 a 70% das NET (só para PC grave com cadeira de rodas e/ou gastrostomia): ${n(dri, 0)} × 0,5 a × 0,7 = <b>${valorDe(metodos[2])}</b>.`,
      `Krick: BRM = ${n(Number(e.area), 2)} × ${n(Number(e.taxa), 1)} × 24 = ${n(k.brm, 1)}; × ${n(Number(e.tonus), 1)} (tônus) × ${n(Number(e.atividade), 1)} (atividade) + 5 × ${n(Number(e.ganho), 0)} g (crescimento) = <b>${valorDe(metodos[3])}</b>.`,
    ],
    rotulo: "4 métodos, 4 respostas",
    detalhe: "O material não diz qual dos quatro usar. A escolha fica com você; se a prova citar um método, siga o que o enunciado citar.",
  };
}

export function gerarCaso() {
  return {
    dri: sorteio(700, 1800, 50),
    altura: sorteio(80, 150),
    marcha: Object.keys(KCAL_POR_CM)[sorteio(0, 2)],
    area: sorteio(0.5, 1.4, 0.05),
    taxa: sorteio(20, 45),
    tonus: ["0.9", "1", "1.1"][sorteio(0, 2)],
    atividade: ["1.1", "1.2", "1.3"][sorteio(0, 2)],
    ganho: sorteio(0, 20, 5),
    pedido: ["dri", "altura", "krick"][sorteio(0, 2)],
  };
}

export function conferir(caso, resposta) {
  const sol = resolver(caso);
  return { ok: confereNumero(sol.esperado, resposta, 1), esperado: `${n(sol.esperado, 0)} kcal/dia`, solucao: sol };
}
