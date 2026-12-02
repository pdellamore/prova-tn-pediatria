// node --test testes/conquistas.test.mjs
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const guardado = new Map();
globalThis.localStorage = {
  getItem: (k) => (guardado.has(k) ? guardado.get(k) : null),
  setItem: (k, v) => void guardado.set(k, String(v)),
  removeItem: (k) => void guardado.delete(k),
};

const { conferirConquistas, limiteMetade, ultimasTentativas } = await import("../docs/js/conquistas.js");
const { ler, mudar } = await import("../docs/js/store.js");
const { TRILHAS } = await import("../docs/js/config.js");

const zerar = () => mudar((e) => { e.badges = []; e.questoes = {}; e.licoes = {}; });
beforeEach(() => { guardado.clear(); zerar(); });

const dados = (arq) => JSON.parse(readFileSync(new URL(`../docs/data/${arq}`, import.meta.url), "utf8"));
const modulosDe = (n) => Array.from({ length: n }, (_, i) => ({ id: `M${i}`, trilha: TRILHAS[i % 4].id }));
const concluir = (k) => mudar((e) => { for (let i = 0; i < k; i++) e.licoes[`M${i}`] = { concluida: true }; });

test("metade das lições é calculada do conteúdo, não fixa", () => {
  assert.equal(limiteMetade(25), 13);
  assert.equal(limiteMetade(10), 5);
  // com 25 lições, 11 concluídas NÃO bastam (um 11 fixo no código falharia aqui)
  concluir(11);
  conferirConquistas({ modulos: modulosDe(25), questoes: [] });
  assert.ok(!ler().badges.includes("metade-das-licoes"));
  concluir(13);
  conferirConquistas({ modulos: modulosDe(25), questoes: [] });
  assert.ok(ler().badges.includes("metade-das-licoes"));
});

test("com 10 lições, 5 concluídas já são metade (um 11 fixo falharia aqui)", () => {
  concluir(5);
  conferirConquistas({ modulos: modulosDe(10), questoes: [] });
  assert.ok(ler().badges.includes("metade-das-licoes"));
});

const tent = (i, extra) => ({ em: i, escolha: 0, certa: true, confianca: "certeza", ...extra });
const comQuestoes = (lista) => mudar((e) => { lista.forEach((t, i) => { e.questoes[`Q${i}`] = { tentativas: [t] }; }); });

test("sem-chute é recuperável: só as 25 respostas mais recentes contam", () => {
  const lista = Array.from({ length: 30 }, (_, i) => tent(i, i === 2 ? { confianca: "chute" } : {}));
  comQuestoes(lista); // o chute é a 3ª; as últimas 25 (índices 5 a 29) estão limpas
  conferirConquistas({ modulos: modulosDe(25), questoes: [] });
  assert.ok(ler().badges.includes("sem-chute"));
});

test("sem-chute não sai se há chute entre as 25 mais recentes", () => {
  const lista = Array.from({ length: 30 }, (_, i) => tent(i, i === 20 ? { confianca: "chute" } : {}));
  comQuestoes(lista);
  conferirConquistas({ modulos: modulosDe(25), questoes: [] });
  assert.ok(!ler().badges.includes("sem-chute"));
});

test("sem-acerto-falso: erro marcado Certeza dentro da janela impede; fora dela, não", () => {
  comQuestoes(Array.from({ length: 30 }, (_, i) => tent(i, i === 20 ? { certa: false } : {})));
  conferirConquistas({ modulos: modulosDe(25), questoes: [] });
  assert.ok(!ler().badges.includes("sem-acerto-falso"));
  zerar();
  comQuestoes(Array.from({ length: 30 }, (_, i) => tent(i, i === 1 ? { certa: false } : {})));
  conferirConquistas({ modulos: modulosDe(25), questoes: [] });
  assert.ok(ler().badges.includes("sem-acerto-falso"));
});

test("menos de 25 respostas não dão as conquistas de janela", () => {
  assert.deepEqual(ultimasTentativas({ a: { tentativas: [tent(1)] } }, 25), []);
});

test("todo badge que o código concede existe em badges.json, e vice-versa", () => {
  const catalogo = new Set(dados("badges.json").map((b) => b.id));
  const concedidos = new Set();
  const raiz = new URL("../docs/js/", import.meta.url);
  const arquivos = [];
  const varrer = (dir) => {
    for (const d of readdirSync(dir, { withFileTypes: true })) {
      if (d.isDirectory()) varrer(new URL(`${d.name}/`, dir));
      else if (d.name.endsWith(".js")) arquivos.push(new URL(d.name, dir));
    }
  };
  varrer(raiz);
  for (const a of arquivos) {
    const src = readFileSync(a, "utf8");
    for (const m of src.matchAll(/darBadge\(\s*"([^"$]+)"\s*\)/g)) concedidos.add(m[1]);
  }
  for (const t of TRILHAS) concedidos.add(`trilha-${t.id}`);
  for (const m of dados("modulos.json")) concedidos.add(`explicou-${m.id}`);
  for (const f of readdirSync(new URL("calc/", raiz))) if (f.endsWith(".js") && !f.startsWith("_")) concedidos.add(`dez-seguidos-${f.slice(0, -3)}`);
  for (const c of dados("chefoes.json")) concedidos.add(c.badge);
  assert.deepEqual([...concedidos].filter((x) => !catalogo.has(x)), [], "concedido e ausente do catálogo");
  assert.deepEqual([...catalogo].filter((x) => !concedidos.has(x)), [], "no catálogo e nunca concedido");
});
