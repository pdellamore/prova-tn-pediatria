/* Estatura estimada na paralisia cerebral: as três fórmulas de Stevenson
   (Barbosa et al., 2013), aula de PC, slide 40. */
import { n, sorteio, confereNumero } from "./_n.js";

// O slide escreve "2,69 X AJ + 24,2 + 1,1" e não diz o que é o último termo
// (ponto de atenção pc-stevenson-termo-final). A calculadora mostra os DOIS
// resultados, sem o termo e com o termo somado, e não elege nenhum.
const FORMULAS = {
  joelho: { nome: "altura do joelho (AJ)", sigla: "AJ", a: 2.69, b: 24.2, extra: 1.1, faixa: [25, 55] },
  tibia: { nome: "comprimento da tíbia (CT)", sigla: "CT", a: 3.26, b: 30.8, extra: 1.4, faixa: [18, 40] },
  braco: { nome: "comprimento do braço (CB)", sigla: "CB", a: 4.35, b: 21.8, extra: 1.7, faixa: [15, 30] },
};

export const meta = {
  id: "estatura_pc",
  trilha: "neuro",
  prioridade: "I",
  titulo: "Estatura estimada na paralisia cerebral",
  descricao: "As três fórmulas de Stevenson: altura do joelho, comprimento da tíbia e comprimento do braço.",
  fonte: { tipo: "slide", arquivo: "TNP_Paralisia_Cerebral", pagina: 40 },
  ambiguidade: "pc-stevenson-termo-final",
};

export const campos = [
  {
    id: "medida",
    rot: "Medida usada",
    tipo: "select",
    opcoes: [
      ["joelho", "Altura do joelho (AJ)"],
      ["tibia", "Comprimento da tíbia (CT)"],
      ["braco", "Comprimento do braço (CB)"],
    ],
  },
  { id: "valor", rot: "Valor da medida (cm)", passo: "0.1" },
];

export const exemplo = {
  dados: { medida: "joelho", valor: 30 },
  nota: "O slide traz um último termo (+ 1,1; + 1,4; + 1,7) e não diz o que ele representa. A conta mostra o resultado sem o termo e com o termo, e não escolhe um.",
};

export function resolver({ medida, valor }) {
  const f = FORMULAS[medida];
  const v = Number(valor);
  const semTermo = f.a * v + f.b;
  const comTermo = semTermo + f.extra;
  return {
    valor: semTermo, // sem o termo final; é o valor fixado pelo brief (AJ 30 cm = 104,9 cm)
    semTermo,
    comTermo,
    esperado: Math.round(semTermo * 10) / 10,
    esperadoComTermo: Math.round(comTermo * 10) / 10,
    passos: [
      `Fórmula para ${f.nome}: ${n(f.a)} × ${f.sigla} + ${n(f.b, 1)} + ${n(f.extra, 1)}.`,
      `${n(f.a)} × ${n(v, 1)} = ${n(f.a * v, 2)}.`,
      `Sem o termo final: ${n(f.a * v, 2)} + ${n(f.b, 1)} = <b>${n(semTermo, 1)} cm</b>.`,
      `Com o termo final somado: ${n(semTermo, 1)} + ${n(f.extra, 1)} = <b>${n(comTermo, 1)} cm</b>.`,
      `O slide escreve o "+ ${n(f.extra, 1)}" e não diz o que ele é; os dois resultados ficam lado a lado e nenhum é escolhido.`,
    ],
    rotulo: `${n(semTermo, 1)} cm sem o termo final · ${n(comTermo, 1)} cm com o termo`,
    detalhe: `Estatura estimada pela ${f.nome}. O material não diz se o termo final entra na conta; se a prova trouxer a fórmula, siga o que o enunciado pedir.`,
  };
}

export function gerarCaso() {
  const medida = ["joelho", "tibia", "braco"][sorteio(0, 2)];
  const [a, b] = FORMULAS[medida].faixa;
  return { medida, valor: sorteio(a, b) };
}

export function conferir(caso, resposta) {
  const sol = resolver(caso);
  // Como o material não diz qual vale, a resposta é aceita com ou sem o termo.
  const ok = confereNumero(sol.esperado, resposta, 0.1) || confereNumero(sol.esperadoComTermo, resposta, 0.1);
  return { ok, esperado: `${n(sol.esperado, 1)} cm (sem o termo) ou ${n(sol.esperadoComTermo, 1)} cm (com o termo)`, solucao: sol };
}
