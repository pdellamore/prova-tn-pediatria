/* Conquistas que não dependem de um clique específico: elas são deduzidas do
   estado guardado e conferidas a cada tela desenhada. As demais (sequências de
   cálculo, chefões, mini-jogos, Feynman por lição) são dadas no próprio lugar. */

import { ler } from "./store.js";
import { darBadge, streak } from "./xp.js";
import { listaDeErros } from "./screens/questoes.js";
import { TRILHAS } from "./config.js";

export function conferirConquistas(c) {
  const e = ler();
  const concluidas = Object.values(e.licoes || {}).filter((l) => l && l.concluida);

  if (concluidas.length >= 1) darBadge("primeira-licao");
  if (concluidas.length >= 11) darBadge("metade-das-licoes");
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

  const comChute = Object.values(e.questoes || {}).some((q) =>
    (q?.tentativas || []).some((t) => t.confianca === "chute"),
  );
  if (respondidas >= 25 && !comChute) darBadge("sem-chute");

  const acertoFalso = Object.values(e.questoes || {}).some((q) =>
    (q?.tentativas || []).some((t) => !t.certa && t.confianca === "certeza"),
  );
  if (respondidas >= 25 && !acertoFalso) darBadge("sem-acerto-falso");

  const cardsVistos = Object.keys(e.cards || {}).length;
  if (cardsVistos >= 100) darBadge("cem-cards");
}
