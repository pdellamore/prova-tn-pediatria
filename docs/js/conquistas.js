/* Conquistas que não dependem de um clique específico: elas são deduzidas do
   estado guardado e conferidas a cada tela desenhada. As demais (sequências de
   cálculo, chefões, mini-jogos, Feynman por lição) são dadas no próprio lugar. */

import { ler } from "./store.js";
import { darBadge, streak } from "./xp.js";
import { listaDeErros } from "./screens/questoes.js";
import { TRILHAS } from "./config.js";

/** A metade (arredondada para cima) das lições que existem de fato: nunca um número escrito à mão. */
export function limiteMetade(totalLicoes) {
  return Math.ceil(totalLicoes / 2);
}

/** As `n` tentativas de questão mais recentes, de qualquer questão ou chefão; [] se ainda há menos de `n`. */
export function ultimasTentativas(questoes, n) {
  const todas = Object.values(questoes || {}).flatMap((q) => q?.tentativas || []);
  if (todas.length < n) return [];
  return todas.sort((a, b) => (a.em || 0) - (b.em || 0)).slice(-n);
}

export const JANELA_QUESTOES = 25;

export function conferirConquistas(c) {
  const e = ler();
  const concluidas = Object.values(e.licoes || {}).filter((l) => l && l.concluida);

  if (concluidas.length >= 1) darBadge("primeira-licao");
  if (c.modulos.length && concluidas.length >= limiteMetade(c.modulos.length)) darBadge("metade-das-licoes");
  if (c.modulos.length && concluidas.length >= c.modulos.length) darBadge("todas-as-licoes");

  for (const { id: t } of TRILHAS) {
    const mods = c.modulos.filter((m) => m.trilha === t);
    if (mods.length && mods.every((m) => e.licoes[m.id]?.concluida)) darBadge(`trilha-${t}`);
  }

  const s = streak();
  if (s >= 3) darBadge("streak-3");
  if (s >= 5) darBadge("streak-5");

  if (Object.keys(e.feynman || {}).length >= 5) darBadge("feynman-5");

  const respondidas = Object.values(e.questoes || {}).reduce((n, q) => n + (q?.tentativas?.length ? 1 : 0), 0);
  if (respondidas >= 30 && listaDeErros(c, e).length === 0) darBadge("erros-zerados");

  /* Janela deslizante: vale para as últimas 25 respostas, então um deslize antigo não fecha a conquista. */
  const janela = ultimasTentativas(e.questoes, JANELA_QUESTOES);
  if (janela.length && janela.every((t) => t.confianca !== "chute")) darBadge("sem-chute");
  if (janela.length && janela.every((t) => t.certa || t.confianca !== "certeza")) darBadge("sem-acerto-falso");

  const cardsVistos = Object.keys(e.cards || {}).length;
  if (cardsVistos >= 100) darBadge("cem-cards");
}
