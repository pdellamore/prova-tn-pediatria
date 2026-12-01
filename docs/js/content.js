/* Carrega o conteúdo dos JSON em data/. O código não conhece o conteúdo:
   para corrigir um número, edite o JSON e recarregue.

   O cronograma é o único que não vem pronto: cada dia traz um `offset` em
   relação à prova (−5 é cinco dias antes, 0 é a manhã da prova) e as datas
   são calculadas aqui, a partir da data em vigor. Assim, mudar a data da
   prova em Ajustes reorganiza a semana inteira sem editar nada. */

import { dataDaProva } from "./config.js";
import { deslocar, rotuloCurto, rotuloLongo } from "./clock.js";

const cache = new Map();

async function carregar(caminho) {
  if (cache.has(caminho)) return cache.get(caminho);
  const p = fetch(`data/${caminho}`, { cache: "no-cache" }).then(async (r) => {
    if (!r.ok) throw new Error(`não consegui ler data/${caminho} (${r.status})`);
    return r.json();
  });
  cache.set(caminho, p);
  return p;
}

let base = null;

export async function conteudo() {
  if (base) return base;
  const [modulos, cronograma, flashcards, questoes, badges, ambiguidades, chefoes, vf, numeros, ligar, casos] =
    await Promise.all([
      carregar("modulos.json"),
      carregar("cronograma.json"),
      carregar("flashcards.json"),
      carregar("questoes.json"),
      carregar("badges.json"),
      carregar("ambiguidades.json"),
      carregar("chefoes.json"),
      carregar("vf.json"),
      carregar("numeros.json"),
      carregar("ligar.json"),
      carregar("casos.json"),
    ]);
  const porId = (lista) => Object.fromEntries(lista.map((x) => [x.id, x]));
  base = {
    modulos,
    cronograma: datar(cronograma),
    flashcards,
    questoes,
    badges,
    chefoes,
    vf,
    numeros,
    ligar,
    casos,
    ambiguidades: porId(ambiguidades),
    moduloPorId: porId(modulos),
    questaoPorId: porId(questoes),
    cardPorId: porId(flashcards),
    cronogramaBruto: cronograma,
  };
  return base;
}

/** Põe data, rótulo curto e rótulo longo em cada dia, a partir do `offset`. */
export function datar(dias, prova = dataDaProva()) {
  return dias.map((d) => {
    const data = deslocar(prova, d.offset);
    return { ...d, data, curto: rotuloCurto(data), rotulo: rotuloLongo(data) };
  });
}

/** Recalcula o cronograma depois de a data da prova mudar. */
export function redatar() {
  if (base) base.cronograma = datar(base.cronogramaBruto);
  return base;
}

export async function licao(id) {
  return carregar(`licoes/${id}.json`);
}

export function cardsDoModulo(c, modulos) {
  const set = new Set(modulos);
  return c.flashcards.filter((f) => set.has(f.modulo));
}

export function questoesDoModulo(c, modulos) {
  const set = new Set(modulos);
  return c.questoes.filter((q) => set.has(q.modulo));
}

/** Módulos liberados até o dia escolhido do cronograma (os outros aparecem, mas marcados). */
export function modulosAte(c, diaIdx) {
  const libera = new Set();
  c.cronograma.forEach((d, i) => {
    if (i <= diaIdx) (d.modulos || []).forEach((m) => libera.add(m));
  });
  return libera;
}
