/* Identidade do aplicativo e a única data que precisa ser mexida.

   A DATA DA PROVA é o único número a ajustar quando o calendário mudar: todo o
   cronograma (os cinco dias de estudo e a revisão relâmpago) é calculado a
   partir dela, e a repetição espaçada comprime os intervalos até a manhã da
   prova. Dá para trocar aqui, no código, ou pela tela Ajustes — o valor
   escolhido em Ajustes vale mais do que este. */

export const APP = "ne";

/** Data da prova, em AAAA-MM-DD, e a hora em que o estudo acaba. */
export const PROVA_PADRAO = "2026-11-04";
export const HORA_PROVA = 7;

const CHAVE_PROVA = `${APP}:prova`;

function valida(iso) {
  return typeof iso === "string" && /^\d{4}-\d{2}-\d{2}$/.test(iso) && !Number.isNaN(Date.parse(iso));
}

/** A data da prova em vigor: a de Ajustes, se houver, senão a padrão. */
export function dataDaProva() {
  try {
    const salva = localStorage.getItem(CHAVE_PROVA);
    if (valida(salva)) return salva;
  } catch {
    /* sem armazenamento: vale a data padrão */
  }
  return PROVA_PADRAO;
}

export function definirDataDaProva(iso) {
  if (!valida(iso)) return false;
  try {
    localStorage.setItem(CHAVE_PROVA, iso);
  } catch {
    return false;
  }
  return true;
}

export function limparDataDaProva() {
  try {
    localStorage.removeItem(CHAVE_PROVA);
  } catch {
    /* idem */
  }
}

/** true quando ela ainda não confirmou a data — a tela Hoje pede para conferir. */
export function dataEhPadrao() {
  return dataDaProva() === PROVA_PADRAO;
}

/** As três trilhas. O código não sabe os nomes: lê daqui. */
export const TRILHAS = [
  { id: "avaliar", nome: "Avaliar", titulo: "Trilha Avaliar", sub: "composição corporal e gasto energético" },
  { id: "treinar", nome: "Treinar", titulo: "Trilha Treinar", sub: "exercício aeróbico e treino de força" },
  { id: "repor", nome: "Repor", titulo: "Trilha Repor", sub: "hidratação e suplementação" },
];

export const TRILHA_PADRAO = TRILHAS[0].id;

export function trilhaPorId(id) {
  return TRILHAS.find((t) => t.id === id) || TRILHAS[0];
}

export function nomeTrilha(id) {
  return trilhaPorId(id).nome;
}
