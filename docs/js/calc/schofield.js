/* Schofield (ESPGHAN 2017, Neuropediatria p. 14) e TMB × 1,1 (Romano et al.,
   2017, Neuropediatria p. 15).
   O slide da Schofield NÃO informa a unidade do resultado (ponto de atenção
   neuro-energia-metodos): por isso o número da Schofield sai sem unidade. O
   único "kcal" do arquivo está na fórmula de Romano. */
import { n, sorteio, confereNumero } from "./_n.js";

export const meta = {
  id: "schofield",
  trilha: "neuro",
  prioridade: "I",
  titulo: "Schofield e TMB × 1,1",
  descricao: "As equações da aula de Neuropediatria para estimar a energia no comprometimento neurológico.",
  fonte: { tipo: "slide", arquivo: "TNP_Neuropediatria", pagina: 14 },
  ambiguidade: "neuro-energia-metodos",
};

export const campos = [
  { id: "sexo", rot: "Sexo", tipo: "select", opcoes: [["M", "Menino"], ["F", "Menina"]] },
  { id: "peso", rot: "Peso (kg)", passo: "0.1" },
  { id: "altura", rot: "Altura (cm) — só para a TMB de Romano", passo: "0.1" },
  { id: "idade", rot: "Idade (anos)", passo: "0.1" },
  {
    id: "pedido",
    rot: "Equação pedida (só na prática)",
    tipo: "select",
    opcoes: [["schofield", "Schofield"], ["romano", "TMB × 1,1 (Romano)"]],
  },
];

export const exemplo = {
  dados: { sexo: "F", peso: 40, altura: 150, idade: 12, pedido: "schofield" },
  nota: "O slide da Schofield não informa a unidade do resultado. Só a fórmula de Romano diz kcal/dia.",
};

export function resolver(e) {
  const P = Number(e.peso);
  const A = Number(e.altura);
  const I = Number(e.idade);
  const menino = e.sexo === "M";
  const faixa = I >= 10 && I <= 18;

  const schofield = faixa ? (menino ? (0.074 * P + 2.754) * 1000 : (0.056 * P + 2.898) * 1000) : null;
  const tmb = menino ? 66.5 + 13.75 * P + 5.003 * A - 6.775 * I : 65.1 + 9.56 * P + 1.85 * A - 4.676 * I;
  const romano = tmb * 1.1;

  const passosSchofield = faixa
    ? [
        menino
          ? `Schofield, menino 10-18 anos: (0,074 × ${n(P, 1)} + 2,754) × 1.000 = <b>${n(schofield, 0)}</b> (o slide não informa a unidade).`
          : `Schofield, menina 10-18 anos: (0,056 × ${n(P, 1)} + 2,898) × 1.000 = <b>${n(schofield, 0)}</b> (o slide não informa a unidade).`,
      ]
    : [`Schofield: o slide só traz as equações de 10 a 18 anos; para menores manda usar as equações da idade, que ele não apresenta.`];
  const passosRomano = [
    menino
      ? `TMB (menino) = 66,5 + 13,75 × ${n(P, 1)} + 5,003 × ${n(A, 1)} − 6,775 × ${n(I, 1)} = ${n(tmb, 1)}.`
      : `TMB (menina) = 65,1 + 9,56 × ${n(P, 1)} + 1,850 × ${n(A, 1)} − 4,676 × ${n(I, 1)} = ${n(tmb, 1)}.`,
    `Energia (kcal/dia) = TMB × 1,1 = ${n(tmb, 1)} × 1,1 = <b>${n(romano, 0)} kcal/dia</b>.`,
  ];

  const pedidoRomano = e.pedido === "romano";
  const detalhe = faixa
    ? `Schofield: o slide não informa a unidade do resultado, por isso o número sai sem unidade. TMB × 1,1 = ${n(romano, 0)} kcal/dia (o slide diz kcal/dia). Os slides chamam as equações de ponto de partida e não dizem qual usar primeiro.`
    : "Schofield só está no slide para 10-18 anos; fora dessa faixa não há equação no material. A de Romano não traz limite de idade.";
  return {
    schofield,
    tmb,
    romano,
    esperado: pedidoRomano ? Math.round(romano) : schofield === null ? null : Math.round(schofield),
    passos: [...passosSchofield, ...passosRomano],
    rotulo: faixa ? `Schofield ${n(schofield, 0)} (sem unidade no slide)` : `Romano ${n(romano, 0)} kcal/dia`,
    detalhe,
  };
}

export function gerarCaso() {
  return {
    sexo: ["M", "F"][sorteio(0, 1)],
    peso: sorteio(25, 70),
    altura: sorteio(125, 175),
    idade: sorteio(10, 18),
    pedido: ["schofield", "romano"][sorteio(0, 1)],
  };
}

export function conferir(caso, resposta) {
  const sol = resolver(caso);
  const unidade = caso.pedido === "romano" ? " kcal/dia" : " (sem unidade no slide)";
  return { ok: confereNumero(sol.esperado, resposta, 1), esperado: `${n(sol.esperado, 0)}${unidade}`, solucao: sol };
}
