/* Carrega o conteúdo dos JSON em data/. O código não conhece o conteúdo:
   para corrigir um número, edite o JSON e recarregue.

   As etapas (etapas.json) organizam o estudo por tema, sem calendário: não há
   data de prova. Cada etapa é uma sugestão do que estudar agora, nunca um portão. */

const cache = new Map();

async function carregar(caminho) {
  if (cache.has(caminho)) return cache.get(caminho);
  const p = fetch(`data/${caminho}`, { cache: "no-cache" }).then(async (r) => {
    if (!r.ok) throw new Error(`não consegui ler data/${caminho} (${r.status})`);
    return r.json();
  });
  // Uma falha de rede não pode ficar guardada: a próxima tentativa começa do zero.
  p.catch(() => cache.delete(caminho));
  cache.set(caminho, p);
  return p;
}

let base = null;

export async function conteudo() {
  if (base) return base;
  const [modulos, etapas, flashcards, questoes, badges, ambiguidades, chefoes, vf, numeros, ligar, casos] =
    await Promise.all([
      carregar("modulos.json"),
      carregar("etapas.json"),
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
    etapas,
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
  };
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

/** A etapa que a estudante deve ver agora: a primeira com alguma lição não
    concluída. Só as lições contam, não as missões: a etapa é uma sugestão, e um
    chefão pendente não pode segurá-la. Com tudo concluído, devolve a última. */
export function etapaAtual(c, estado) {
  const licoes = estado?.licoes || {};
  const pendente = c.etapas.find((e) => (e.modulos || []).some((m) => !licoes[m]?.concluida));
  return pendente || c.etapas[c.etapas.length - 1];
}

export function etapaPorId(c, id) {
  return c.etapas.find((e) => e.id === id) || null;
}
