/* Qual ponto de corte usar na FC. Esta calculadora é uma AMBIGUIDADE virando
   ferramenta (fc-pontos-de-corte): o slide diz que "há divergências entre as
   diretrizes" e dá dois conjuntos de cortes conforme o perfil clínico. Ela
   mostra os dois e não elege um; o perfil é dado por quem usa.
   Fontes: aula de FC p. 38 (risco nutricional) e p. 40 (desnutrição e critério ESPEN/ESPGHAN). */
import { n, sorteio, embaralhar } from "./_n.js";

const CONJUNTOS = {
  instavel: {
    id: "instavel",
    nome: "Exacerbação, insuficiência pancreática, pré-transplante ou sem moduladores",
    riscoMin: 10,
    riscoMax: 25,
    desnutricao: 10,
  },
  estavel: {
    id: "estavel",
    nome: "Estável, suficiência pancreática, em uso de moduladores ou pós-transplante",
    riscoMin: 3,
    riscoMax: 15,
    desnutricao: 3,
  },
};

const CLASSES = ["Desnutrição", "Risco nutricional", "Acima da faixa de risco"];

export const meta = {
  id: "corte_fc",
  trilha: "fc",
  prioridade: "E",
  titulo: "Qual ponto de corte usar na FC",
  descricao: "Pelo perfil clínico, o par de cortes de risco e de desnutrição. O material tem dois conjuntos e não elege um.",
  fonte: { tipo: "slide", arquivo: "TNP_Fibrose_Cistica", pagina: 38 },
  ambiguidade: "fc-pontos-de-corte",
};

export const campos = [
  {
    id: "perfil",
    rot: "Perfil clínico do paciente",
    tipo: "select",
    opcoes: [
      ["instavel", "Exacerbação, insuficiência pancreática, pré-transplante ou sem moduladores"],
      ["estavel", "Estável, suficiência pancreática, em moduladores ou pós-transplante"],
    ],
  },
  { id: "percentil", rot: "Percentil de P/E ou IMC e P/I", passo: "1" },
];

export const exemplo = {
  dados: { perfil: "instavel", percentil: 8 },
  nota: "O mesmo percentil muda de classe conforme o perfil: o slide dá os dois conjuntos e não diz qual vale para quem fica entre os perfis.",
};

export function classificar(perfil, percentil) {
  const c = CONJUNTOS[perfil];
  const p = Number(percentil);
  if (p < c.desnutricao) return CLASSES[0];
  if (p >= c.riscoMin && p <= c.riscoMax) return CLASSES[1];
  return CLASSES[2];
}

export function resolver({ perfil, percentil }) {
  const c = CONJUNTOS[perfil];
  const outro = CONJUNTOS[perfil === "instavel" ? "estavel" : "instavel"];
  const temPercentil = percentil !== undefined && percentil !== "" && Number.isFinite(Number(percentil));
  const passos = [
    `Perfil informado: ${c.nome}.`,
    `Corte de risco nutricional: percentil ${c.riscoMin} a ${c.riscoMax}. Corte de desnutrição: percentil < ${c.desnutricao}.`,
    `O outro conjunto do slide (${outro.nome}): risco em percentil ${outro.riscoMin} a ${outro.riscoMax}; desnutrição < ${outro.desnutricao}.`,
    "Critério da ESPEN/ESPGHAN (p. 40): desnutrição por P/E (< 2 anos) ou IMC/I (> 2 anos) abaixo do percentil 5 ou do escore Z -2.",
  ];
  if (temPercentil) {
    const p = Number(percentil);
    passos.push(
      `Percentil ${n(p, 0)}: <b>${classificar(perfil, p)}</b> pelos cortes deste perfil; pelos do outro conjunto seria <b>${classificar(outro.id, p)}</b>.`,
    );
  }
  return {
    conjuntos: [CONJUNTOS.instavel, CONJUNTOS.estavel],
    cortes: { riscoMin: c.riscoMin, riscoMax: c.riscoMax, desnutricao: c.desnutricao },
    esperado: temPercentil ? classificar(perfil, percentil) : "",
    passos,
    rotulo: `Risco: percentil ${c.riscoMin} a ${c.riscoMax} · desnutrição: < p${c.desnutricao}`,
    detalhe:
      "O slide avisa que há divergências entre as diretrizes quanto aos pontos de corte; a diretriz brasileira traz dois, conforme a condição clínica. A calculadora aplica o perfil que você informar e não escolhe por você.",
  };
}

export function gerarCaso() {
  return { perfil: ["instavel", "estavel"][sorteio(0, 1)], percentil: sorteio(1, 30) };
}

export function alternativas() {
  return embaralhar(CLASSES);
}

export function conferir(caso, resposta) {
  const sol = resolver(caso);
  return { ok: resposta === sol.esperado, esperado: sol.esperado, solucao: sol };
}
