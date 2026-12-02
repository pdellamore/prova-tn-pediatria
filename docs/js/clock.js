/* Datas e contagem regressiva.
   A contagem vem da diferença de relógio, não do acúmulo de setInterval:
   aba em segundo plano não atrasa o cronômetro. */

import { dataDaProva, HORA_PROVA } from "./config.js";

export const DIA_MS = 86400000;

/** Data no formato AAAA-MM-DD no fuso do aparelho. */
export function diaISO(d = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function deISO(iso) {
  const [a, m, d] = String(iso).split("-").map(Number);
  return new Date(a, m - 1, d);
}

export function diaAnterior(iso, n = 1) {
  const [a, m, d] = iso.split("-").map(Number);
  return diaISO(new Date(a, m - 1, d - n));
}

/** Desloca uma data ISO por um número de dias (pode ser negativo). */
export function deslocar(iso, dias) {
  return diaAnterior(iso, -dias);
}

/** Quantos dias faltam de hoje até a prova (negativo depois dela); null sem data. */
export function diasParaProva(hoje = diaISO()) {
  const prova = dataDaProva();
  if (!prova) return null;
  return Math.round((deISO(prova) - deISO(hoje)) / DIA_MS);
}

/** Momento em que o estudo acaba: manhã da prova. Nada é agendado depois disso.
    Infinity sem data e com a data já vencida: um teto no passado faria todo
    agendamento cair antes de agora e a fila de revisão nunca esvaziaria. */
export function limite() {
  const prova = dataDaProva();
  if (!prova) return Infinity;
  const d = deISO(prova);
  d.setHours(HORA_PROVA, 0, 0, 0);
  const ts = d.getTime();
  return ts > Date.now() ? ts : Infinity;
}

export function formatarRelogio(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

const DIAS_SEMANA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const DIAS_CURTOS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const MESES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

export function rotuloLongo(iso) {
  const d = deISO(iso);
  return `${DIAS_SEMANA[d.getDay()].replace(/^./, (c) => c.toUpperCase())}, ${d.getDate()} de ${MESES[d.getMonth()]}`;
}

export function rotuloCurto(iso) {
  const d = deISO(iso);
  return `${DIAS_CURTOS[d.getDay()]} ${d.getDate()}`;
}

export function rotuloData(iso) {
  const d = deISO(iso);
  return `${DIAS_SEMANA[d.getDay()]}, ${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
}

/**
 * Contagem regressiva. Devolve uma função para cancelar.
 * aoTique recebe os ms restantes; aoFim dispara uma única vez.
 */
export function contagem(totalMs, aoTique, aoFim) {
  const inicio = Date.now();
  let acabou = false;
  const tique = () => {
    const resta = Math.min(totalMs, Math.max(0, totalMs - (Date.now() - inicio)));
    aoTique(resta);
    if (resta > 0 || acabou) return;
    acabou = true;
    parar();
    if (aoFim) aoFim();
  };
  const t = setInterval(tique, 250);
  const parar = () => {
    clearInterval(t);
    document.removeEventListener("visibilitychange", tique);
  };
  document.addEventListener("visibilitychange", tique);
  tique();
  return parar;
}

/** Relógio de tempo estudado: soma segundos no dia corrente enquanto a aba está visível. */
export function cronometroDeEstudo(aoSomar) {
  let ultimo = Date.now();
  const passo = () => {
    const agora = Date.now();
    const delta = Math.round((agora - ultimo) / 1000);
    ultimo = agora;
    if (document.visibilityState === "visible" && delta > 0 && delta < 120) aoSomar(delta);
  };
  const t = setInterval(passo, 15000);
  document.addEventListener("visibilitychange", passo);
  return () => {
    clearInterval(t);
    document.removeEventListener("visibilitychange", passo);
  };
}
