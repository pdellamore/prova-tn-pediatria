// node --test testes/store.test.mjs
// store.js lê window.localStorage; aqui o `window` existe de verdade, então a sonda,
// a releitura pós-escrita, a cópia de segurança e a recuperação rodam como no navegador.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";

const guardado = new Map();
let escritas = [];
let comportamento = {};

function montar() {
  globalThis.window = {
    localStorage: {
      getItem: (k) => {
        if (comportamento.perderLeitura && k === "tnp:estado") return null;
        return guardado.has(k) ? guardado.get(k) : null;
      },
      setItem: (k, v) => {
        if (comportamento.bloqueado) throw new Error("bloqueado");
        escritas.push(k);
        guardado.set(k, String(v));
      },
      removeItem: (k) => void guardado.delete(k),
    },
  };
}

let n = 0;
/** Carrega um store.js novo (estado lido do depósito de agora). */
async function carregar() {
  n += 1;
  return import(`../docs/js/store.js?inst=${n}`);
}

beforeEach(() => {
  guardado.clear();
  escritas = [];
  comportamento = {};
  montar();
});

test("a sonda abre o armazenamento real e não deixa lixo", async () => {
  const s = await carregar();
  assert.equal(s.semArmazenamento, false);
  assert.equal(guardado.has("tnp:sonda"), false);
  s.mudar((e) => {
    e.xp = 30;
  });
  assert.equal(JSON.parse(guardado.get("tnp:estado")).xp, 30);
});

test("com o armazenamento bloqueado, a sonda cai no depósito em memória e o site segue", async () => {
  comportamento.bloqueado = true;
  const s = await carregar();
  assert.equal(s.semArmazenamento, true);
  s.mudar((e) => {
    e.xp = 5;
  });
  assert.equal(s.ler().xp, 5);
  assert.equal(guardado.size, 0);
});

test("releitura pós-escrita: setItem que não gruda vira falha avisada", async () => {
  const s = await carregar();
  comportamento.perderLeitura = true;
  let avisos = 0;
  s.aoFalharGravacao(() => (avisos += 1));
  s.mudar((e) => {
    e.xp = 1;
  });
  assert.equal(s.saude().falhou, true);
  assert.equal(avisos, 1);
  // e quando volta a gravar, o aviso é desfeito
  comportamento.perderLeitura = false;
  s.mudar((e) => {
    e.xp = 2;
  });
  assert.equal(s.saude().falhou, false);
});

test("a cópia de segurança é gravada na 1ª e na 6ª gravação, não nas outras", async () => {
  const s = await carregar();
  for (let i = 1; i <= 7; i++) {
    escritas = [];
    s.mudar((e) => {
      e.xp = i;
    });
    const copiou = escritas.includes("tnp:estado:copia");
    assert.equal(copiou, i === 1 || i === 6, `gravação ${i}`);
  }
  assert.equal(JSON.parse(guardado.get("tnp:estado:copia")).xp, 6);
  assert.ok(guardado.has("tnp:estado:em"));
});

test("peso: cópia mais pesada vence principal vazia ou ficada para trás, e é regravada", async () => {
  guardado.set("tnp:estado", JSON.stringify({ v: 1, xp: 10 }));
  guardado.set("tnp:estado:copia", JSON.stringify({ v: 1, xp: 500, licoes: { A: { concluida: true } } }));
  const s = await carregar();
  assert.equal(s.ler().xp, 500);
  assert.equal(s.veioDaCopia, true);
  assert.equal(s.saude().veioDaCopia, true);
  assert.equal(JSON.parse(guardado.get("tnp:estado")).xp, 500, "a principal foi reescrita");
});

test("peso: principal mais pesada que a cópia continua valendo", async () => {
  guardado.set("tnp:estado", JSON.stringify({ v: 1, xp: 900 }));
  guardado.set("tnp:estado:copia", JSON.stringify({ v: 1, xp: 100 }));
  const s = await carregar();
  assert.equal(s.ler().xp, 900);
  assert.equal(s.veioDaCopia, false);
});

test("recuperado: principal corrompida e cópia boa", async () => {
  guardado.set("tnp:estado", "{isto não é json");
  guardado.set("tnp:estado:copia", JSON.stringify({ v: 1, xp: 77 }));
  const s = await carregar();
  assert.equal(s.ler().xp, 77);
  assert.equal(s.veioDaCopia, true);
});

test("recuperado: sem nada guardado, começa do zero e não diz que recuperou", async () => {
  const s = await carregar();
  assert.equal(s.ler().xp, 0);
  assert.equal(s.veioDaCopia, false);
});

/* ── importar ── */

async function comProgresso() {
  const s = await carregar();
  s.mudar((e) => {
    e.xp = 1840;
    for (let i = 0; i < 9; i++) e.licoes["M" + i] = { concluida: true };
    e.cards["c1"] = { caixa: 2, proximo: 1, acertos: 3, erros: 1, vistas: 4, ultima: 5 };
    e.cards["c2"] = { caixa: 1, proximo: 1, acertos: 1, erros: 0, vistas: 1, ultima: 5 };
    e.questoes["q1"] = { tentativas: [{ certa: true }] };
    e.badges.push("primeira-licao");
    e.prefs.som = true;
    e.prefs.cortarC = true;
  });
  return s;
}

test("importar: o round-trip válido devolve XP, lições, cards, badges e prefs", async () => {
  const s = await comProgresso();
  const arquivo = s.exportar();
  const antes = JSON.parse(JSON.stringify(s.ler()));
  s.zerar();
  assert.equal(s.ler().xp, 0);
  const r = s.importar(arquivo);
  assert.equal(r.ok, true, r.msg);
  const e = s.ler();
  assert.equal(e.xp, 1840);
  assert.equal(Object.keys(e.licoes).length, 9);
  assert.deepEqual(e.cards, antes.cards);
  assert.deepEqual(e.questoes, antes.questoes);
  assert.deepEqual(e.badges, ["primeira-licao"]);
  assert.equal(e.prefs.som, true);
  assert.equal(e.prefs.cortarC, true);
});

test("importar: a cópia acompanha o importado, e uma nova abertura não ressuscita o progresso velho", async () => {
  const s = await comProgresso();
  const leve = JSON.stringify({ app: "tnp", exportadoEm: "2026-01-01T00:00:00Z", estado: { v: 1, xp: 3, badges: [], licoes: {}, cards: {}, questoes: {}, vf: {}, missoes: {}, chefoes: {}, feynman: {}, tempoPorDia: {}, prefs: {} } });
  assert.equal(s.importar(leve).ok, true);
  const s2 = await carregar();
  assert.equal(s2.ler().xp, 3);
  assert.equal(s2.veioDaCopia, false);
});

const RECUSAS = {
  "lista de questões (outro JSON do site)": () => JSON.stringify([{ id: "Q-1", enunciado: "x" }]),
  "objeto sem relação": () => JSON.stringify({ nome: "lista de compras" }),
  "export de outro app": () => JSON.stringify({ app: "outro", exportadoEm: "2026-01-01", estado: { xp: 5, v: 1 } }),
  "export truncado": (bom) => bom.slice(0, Math.floor(bom.length / 2)),
  "app certo, estado sem a forma esperada": () => JSON.stringify({ app: "tnp", estado: { xp: 5 } }),
  "app certo, xp que não é número": (bom) => {
    const o = JSON.parse(bom);
    o.estado.xp = "muito";
    return JSON.stringify(o);
  },
  "app certo, campo que devia ser objeto é lista": (bom) => {
    const o = JSON.parse(bom);
    o.estado.cards = [];
    return JSON.stringify(o);
  },
  "texto qualquer": () => "olá",
  "null": () => "null",
};

for (const [nome, fazer] of Object.entries(RECUSAS)) {
  test(`importar recusa: ${nome} — e o progresso fica intacto, com a cópia`, async () => {
    const s = await comProgresso();
    const bom = s.exportar();
    const copiaAntes = guardado.get("tnp:estado:copia");
    const r = s.importar(fazer(bom));
    assert.equal(r.ok, false);
    assert.ok(r.msg.length > 10);
    assert.equal(s.ler().xp, 1840);
    assert.equal(Object.keys(s.ler().licoes).length, 9);
    assert.equal(guardado.get("tnp:estado:copia"), copiaAntes, "a cópia de segurança não foi tocada");
    assert.equal(s.haImportacaoAnterior(), false);
  });
}

test("a recusa de arquivo alheio diz que não é do Crescer", async () => {
  const s = await carregar();
  assert.equal(s.importar(JSON.stringify({ nome: "x" })).msg, "Este arquivo não é um progresso do Crescer.");
});

test("examinarImportacao resume o arquivo sem alterar nada", async () => {
  const s = await comProgresso();
  const x = s.examinarImportacao(s.exportar());
  assert.equal(x.ok, true);
  assert.equal(x.resumo.xp, 1840);
  assert.equal(x.resumo.licoes, 9);
  assert.equal(x.resumo.cards, 2);
  assert.ok(x.resumo.exportadoEm);
  assert.equal(s.resumoAtual().xp, 1840);
});

test("importar guarda o progresso anterior e desfazerImportacao o devolve", async () => {
  const s = await comProgresso();
  const outro = JSON.stringify({ app: "tnp", exportadoEm: "2026-02-02T00:00:00Z", estado: { v: 1, xp: 12, badges: [], licoes: {}, cards: {}, questoes: {}, vf: {}, missoes: {}, chefoes: {}, feynman: {}, tempoPorDia: {}, prefs: {} } });
  assert.equal(s.importar(outro).ok, true);
  assert.equal(s.ler().xp, 12);
  assert.equal(s.haImportacaoAnterior(), true);
  const r = s.desfazerImportacao();
  assert.equal(r.ok, true);
  assert.equal(s.ler().xp, 1840);
  assert.equal(Object.keys(s.ler().licoes).length, 9);
  assert.equal(s.haImportacaoAnterior(), false);
  assert.equal(s.desfazerImportacao().ok, false);
  // e a desfeita vale também numa nova abertura
  const s2 = await carregar();
  assert.equal(s2.ler().xp, 1840);
});

test("zerar apaga também o ponto de desfazer", async () => {
  const s = await comProgresso();
  const outro = s.exportar();
  s.importar(outro);
  assert.equal(s.haImportacaoAnterior(), true);
  s.zerar();
  assert.equal(s.haImportacaoAnterior(), false);
  assert.equal(guardado.has("tnp:estado:antes-import"), false);
});

test("entradas que não são objeto em cards são descartadas ao carregar", async () => {
  guardado.set("tnp:estado", JSON.stringify({ v: 1, xp: 4, cards: { a: null, b: 3, c: { caixa: 1 } } }));
  const s = await carregar();
  assert.deepEqual(Object.keys(s.ler().cards), ["c"]);
});

test("o ponto de desfazer expira na primeira gravação normal depois do import", async () => {
  const s = await comProgresso();
  const outro = s.exportar();
  s.importar(outro);
  assert.equal(s.haImportacaoAnterior(), true, "logo após importar, dá para desfazer");

  // Uma gravação normal — ela respondeu alguma coisa. A partir daqui o que está
  // no aparelho é progresso novo dela, e "desfazer a importação" passaria a
  // significar jogar esse progresso fora.
  s.mudar((e) => {
    e.xp += 1;
  });
  assert.equal(s.haImportacaoAnterior(), false, "depois de gravar, o desfazer sai");
  assert.equal(guardado.has("tnp:estado:antes-import"), false);

  // E a tentativa de desfazer recusa, em vez de descartar o progresso novo.
  assert.equal(s.desfazerImportacao().ok, false);
});
