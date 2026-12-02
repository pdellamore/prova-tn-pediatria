/* Identidade do aplicativo (Crescer) e a data da prova.

   Este site nasce SEM data de prova: ela é escolhida pela tela Ajustes e fica
   no armazenamento do navegador. Enquanto não houver data, dataDaProva()
   devolve null e quem chama decide o que mostrar. */

export const APP = "tnp";

/** Sem data padrão: o site não conhece a data da prova até ela ser escolhida. */
export const PROVA_PADRAO = null;
/** Hora (do dia da prova) em que o estudo acaba. */
export const HORA_PROVA = 7;

const CHAVE_PROVA = `${APP}:prova`;

function valida(iso) {
  return typeof iso === "string" && /^\d{4}-\d{2}-\d{2}$/.test(iso) && !Number.isNaN(Date.parse(iso));
}

/** A data da prova escolhida em Ajustes (AAAA-MM-DD), ou null se não houver. */
export function dataDaProva() {
  try {
    const salva = localStorage.getItem(CHAVE_PROVA);
    if (valida(salva)) return salva;
  } catch {
    /* sem armazenamento: fica sem data */
  }
  return null;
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

/** true quando há uma data de prova válida escolhida. */
export function temData() {
  return dataDaProva() !== null;
}

/** As quatro trilhas. O código não sabe os nomes: lê daqui. */
export const TRILHAS = [
  { id: "prematuro", nome: "Prematuro", titulo: "Trilha Prematuro", sub: "nutrição do recém-nascido prematuro" },
  { id: "neuro", nome: "Neuro e PC", titulo: "Trilha Neuro e PC", sub: "doenças neurológicas, paralisia cerebral e dieta cetogênica" },
  { id: "fc", nome: "Fibrose cística", titulo: "Trilha Fibrose cística", sub: "da CFTR à terapia nutricional" },
  { id: "figado", nome: "Fígado na infância", titulo: "Trilha Fígado na infância", sub: "colestase, MASLD, cirrose e transplante" },
];

export const TRILHA_PADRAO = TRILHAS[0].id;

export function trilhaPorId(id) {
  return TRILHAS.find((t) => t.id === id) || TRILHAS[0];
}

export function nomeTrilha(id) {
  return trilhaPorId(id).nome;
}
