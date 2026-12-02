/* Progresso em localStorage. Tudo em try/catch: com armazenamento bloqueado
   o site continua funcionando, só não lembra entre recarregamentos.
   (Mesma ideia do safeStorage do projeto learning-platform.) */

import { APP } from "./config.js";

const CHAVE = `${APP}:estado`;
const COPIA = `${APP}:estado:copia`;
const QUANDO = `${APP}:estado:em`;
const ANTES = `${APP}:estado:antes-import`;
const VERSAO = 1;

function memoria() {
  const dados = new Map();
  return {
    getItem: (k) => (dados.has(k) ? dados.get(k) : null),
    setItem: (k, v) => void dados.set(k, v),
    removeItem: (k) => void dados.delete(k),
    efemero: true,
  };
}

function abrir() {
  try {
    const sonda = `${APP}:sonda`;
    window.localStorage.setItem(sonda, "1");
    window.localStorage.removeItem(sonda);
    return window.localStorage;
  } catch {
    return memoria();
  }
}

const deposito = abrir();

/** true quando o navegador recusou o armazenamento (aba privada, dados bloqueados). */
export const semArmazenamento = deposito.efemero === true;

export function estadoNovo() {
  return {
    v: VERSAO,
    criadoEm: Date.now(),
    xp: 0,
    tempoPorDia: {},
    licoes: {},
    cards: {},
    questoes: {},
    vf: {},
    badges: [],
    missoes: {},
    chefoes: {},
    feynman: {},
    prefs: { som: false, etapaManual: null, cortarC: false, ultimoExport: 0 },
  };
}

function migrar(bruto) {
  const base = estadoNovo();
  if (!bruto || typeof bruto !== "object") return base;
  const e = { ...base, ...bruto };
  e.prefs = { ...base.prefs, ...(bruto.prefs || {}) };
  // diaManual guardava uma data; foi trocado por etapaManual, que guarda um id de etapa.
  delete e.prefs.diaManual;
  delete e.prefs.pomodoro; // o cronômetro nunca existiu; exports antigos ainda podem trazer o campo
  if (typeof e.prefs.etapaManual !== "string") e.prefs.etapaManual = null;
  for (const campo of ["licoes", "cards", "questoes", "vf", "missoes", "chefoes", "feynman", "tempoPorDia"]) {
    if (!e[campo] || typeof e[campo] !== "object" || Array.isArray(e[campo])) e[campo] = {};
  }
  // Entradas que não são objeto (null, número) quebrariam as telas que leem c.ultima, c.caixa...
  for (const campo of ["cards", "licoes", "questoes"]) {
    for (const k of Object.keys(e[campo])) {
      if (!e[campo][k] || typeof e[campo][k] !== "object") delete e[campo][k];
    }
  }
  if (!Array.isArray(e.badges)) e.badges = [];
  if (typeof e.xp !== "number" || !isFinite(e.xp)) e.xp = 0;
  e.v = VERSAO;
  return e;
}

/** Lê uma chave e devolve o objeto, ou null se estiver faltando ou corrompida. */
function lerChave(k) {
  try {
    const cru = deposito.getItem(k);
    if (!cru) return null;
    const obj = JSON.parse(cru);
    return obj && typeof obj === "object" ? obj : null;
  } catch {
    return null;
  }
}

/** Entre duas versões do progresso, fica com a que tem mais trabalho feito. */
function peso(e) {
  if (!e) return -1;
  const n = (o) => (o && typeof o === "object" ? Object.keys(o).length : 0);
  return (Number(e.xp) || 0) + n(e.licoes) + n(e.cards) + n(e.questoes);
}

let recuperado = false;

let estado = (() => {
  const principal = lerChave(CHAVE);
  const copia = lerChave(COPIA);
  // A cópia só entra em cena se a principal sumiu, corrompeu ou ficou para trás.
  if (peso(copia) > peso(principal)) {
    recuperado = principal !== null || copia !== null;
    return migrar(copia);
  }
  return migrar(principal);
})();

/** true quando o progresso veio da cópia de segurança, não da chave principal. */
export const veioDaCopia = recuperado;

const ouvintes = new Set();

export function ler() {
  return estado;
}

/** Aplica uma mutação e persiste. O callback recebe o estado para alterar no lugar. */
export function mudar(fn) {
  try {
    fn(estado);
  } catch (erro) {
    console.error("mudança de estado falhou", erro);
    return estado;
  }
  gravar();
  for (const fn2 of ouvintes) {
    try {
      fn2(estado);
    } catch {
      /* um ouvinte quebrado não derruba os outros */
    }
  }
  return estado;
}

export function aoMudar(fn) {
  ouvintes.add(fn);
  return () => ouvintes.delete(fn);
}

let falhou = false;
let gravadoEm = 0;
let gravacoes = 0;
const avisados = new Set();

/** Estado do armazenamento, para a tela de ajustes mostrar a verdade. */
export function saude() {
  return {
    efemero: semArmazenamento,
    falhou,
    gravadoEm,
    veioDaCopia: recuperado,
    bytes: (() => {
      try {
        return (deposito.getItem(CHAVE) || "").length;
      } catch {
        return 0;
      }
    })(),
  };
}

/** Avisa a interface quando o progresso deixa de ser salvo. */
export function aoFalharGravacao(fn) {
  avisados.add(fn);
  return () => avisados.delete(fn);
}

function gravar(forcarCopia) {
  const texto = (() => {
    try {
      return JSON.stringify(estado);
    } catch {
      return null;
    }
  })();
  if (texto === null) return marcarFalha();

  try {
    deposito.setItem(CHAVE, texto);
    // Confere que foi mesmo para o disco: Safari em modo restrito aceita o
    // setItem e devolve vazio na leitura seguinte.
    if (deposito.getItem(CHAVE) !== texto) return marcarFalha();
  } catch {
    return marcarFalha();
  }

  // Cópia de segurança a cada 5 gravações: se a principal corromper no meio de
  // uma escrita, o que se perde é um punhado de cliques, não a semana inteira.
  gravacoes += 1;
  if (forcarCopia || gravacoes % 5 === 1) {
    try {
      deposito.setItem(COPIA, texto);
      deposito.setItem(QUANDO, String(Date.now()));
    } catch {
      /* sem espaço para a cópia: a principal já está salva, segue o jogo */
    }
  }

  // O ponto de desfazer vale para "acabei de escolher o arquivo errado", não
  // para uma semana depois: a primeira gravação normal (um card, uma questão)
  // já é progresso novo dela, e manter o desfazer passaria a significar jogar
  // esse progresso fora. `importar`, `desfazerImportacao` e a recuperação
  // gravam com `forcarCopia`, então não caem aqui.
  if (!forcarCopia) {
    try {
      if (deposito.getItem(ANTES) !== null) deposito.removeItem(ANTES);
    } catch {
      /* não deu para limpar o ponto de desfazer: não é motivo para perder a gravação */
    }
  }

  gravadoEm = Date.now();
  if (falhou) {
    falhou = false;
    for (const fn of avisados) {
      try {
        fn(saude());
      } catch {
        /* idem */
      }
    }
  }
}

function marcarFalha() {
  if (falhou) return;
  falhou = true;
  for (const fn of avisados) {
    try {
      fn(saude());
    } catch {
      /* um ouvinte quebrado não derruba os outros */
    }
  }
}

// Se o progresso veio da cópia, a chave principal está corrompida ou atrasada.
// Reescreve na hora, para a próxima visita não depender de novo da cópia.
if (recuperado) gravar(true);

/** Texto do arquivo de backup. */
export function exportar() {
  return JSON.stringify({ app: APP, exportadoEm: new Date().toISOString(), estado }, null, 2);
}

const CAMPOS_OBJETO = ["licoes", "cards", "questoes", "vf", "missoes", "chefoes", "feynman", "tempoPorDia", "prefs"];

function ehObjeto(x) {
  return !!x && typeof x === "object" && !Array.isArray(x);
}

function contarConcluidas(licoes) {
  return Object.values(licoes || {}).filter((l) => l && l.concluida).length;
}

function resumoDe(e, exportadoEm) {
  return {
    xp: Number(e.xp) || 0,
    licoes: contarConcluidas(e.licoes),
    cards: Object.keys(e.cards || {}).length,
    exportadoEm: exportadoEm || null,
  };
}

/** Resumo do progresso que está no aparelho agora (para mostrar o que será substituído). */
export function resumoAtual() {
  return resumoDe(estado, null);
}

/**
 * Confere se o texto é mesmo um progresso do Crescer, sem tocar em nada.
 * Devolve {ok, msg} ou, se válido, {ok:true, estado, resumo}.
 */
export function examinarImportacao(texto) {
  let obj;
  try {
    obj = JSON.parse(texto);
  } catch {
    return { ok: false, msg: "Arquivo não é um JSON válido (ou está cortado)." };
  }
  const naoE = { ok: false, msg: "Este arquivo não é um progresso do Crescer." };
  if (!ehObjeto(obj) || obj.app !== APP || !ehObjeto(obj.estado)) return naoE;
  const b = obj.estado;
  if (typeof b.v !== "number" || b.v > VERSAO) return naoE;
  if (typeof b.xp !== "number" || !isFinite(b.xp) || b.xp < 0) return naoE;
  if (!Array.isArray(b.badges)) return naoE;
  for (const campo of CAMPOS_OBJETO) {
    if (!ehObjeto(b[campo])) return naoE;
  }
  const novo = migrar(b);
  return { ok: true, msg: "Arquivo válido.", estado: novo, resumo: resumoDe(novo, obj.exportadoEm) };
}

/** Há uma importação que ainda dá para desfazer? */
export function haImportacaoAnterior() {
  return lerChave(ANTES) !== null;
}

function avisarOuvintes() {
  for (const fn of ouvintes) {
    try {
      fn(estado);
    } catch {
      /* um ouvinte quebrado não derruba os outros */
    }
  }
}

/** Importa um JSON exportado antes. Guarda o progresso atual para dar para desfazer. Devolve {ok, msg}. */
export function importar(texto) {
  const r = examinarImportacao(texto);
  if (!r.ok) return { ok: false, msg: r.msg };
  try {
    deposito.setItem(ANTES, JSON.stringify(estado));
    if (deposito.getItem(ANTES) === null) throw new Error("não gravou");
  } catch {
    return { ok: false, msg: "Não consegui guardar o progresso atual antes de trocar; nada foi alterado." };
  }
  estado = r.estado;
  // A cópia de segurança precisa acompanhar: se ficasse com a versão mais pesada
  // de antes, a próxima abertura "recuperaria" o progresso velho por cima do importado.
  gravar(true);
  avisarOuvintes();
  return { ok: true, msg: "Progresso importado. Dá para desfazer logo abaixo." };
}

/** Devolve o progresso que existia antes da última importação. */
export function desfazerImportacao() {
  const anterior = lerChave(ANTES);
  if (!anterior) return { ok: false, msg: "Não há importação para desfazer." };
  estado = migrar(anterior);
  try {
    deposito.removeItem(ANTES);
  } catch {
    /* sem importância: só some a possibilidade de desfazer de novo */
  }
  gravar(true);
  avisarOuvintes();
  return { ok: true, msg: "Importação desfeita: o progresso anterior voltou." };
}

export function zerar() {
  estado = estadoNovo();
  try {
    deposito.removeItem(COPIA);
    deposito.removeItem(QUANDO);
    deposito.removeItem(ANTES);
  } catch {
    /* se não dá para apagar a cópia, a gravação abaixo ao menos a sobrescreve */
  }
  gravar(true);
  for (const fn of ouvintes) {
    try {
      fn(estado);
    } catch {
      /* idem */
    }
  }
}

/* ── tema ── */

export function tema() {
  const explicito = document.documentElement.dataset.tema;
  if (explicito) return explicito;
  try {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "escuro" : "claro";
  } catch {
    return "claro";
  }
}

export function alternarTema() {
  const proximo = tema() === "escuro" ? "claro" : "escuro";
  document.documentElement.dataset.tema = proximo;
  try {
    localStorage.setItem(`${APP}:tema`, proximo);
  } catch {
    /* sem armazenamento o tema vale só para esta visita */
  }
  return proximo;
}
