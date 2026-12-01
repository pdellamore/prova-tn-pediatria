// node --test  (da raiz)
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { DIAGRAMAS, diagrama } from "../docs/js/diagramas/index.js";

// Os sete diagramas da §7.5 do design, na ordem em que lá aparecem.
const IDS = [
  "cftr-tres-tecidos",
  "fc-tres-setas",
  "colestase-tcm-vitaminas",
  "atresia-kasai-transplante",
  "gmfcs-niveis",
  "via-alimentacao-algoritmo",
  "prematuro-transicao-vias",
];

const TRILHAS = ["prematuro", "neuro", "fc", "figado"];

test("os sete diagramas existem pelos ids da §7.5 do design", () => {
  assert.deepEqual(Object.keys(DIAGRAMAS).sort(), [...IDS].sort());
  for (const id of IDS) {
    const html = diagrama(id);
    assert.match(html, /<figure class="diagrama"/, id);
    assert.match(html, /<svg [^>]*viewBox="0 0 \d+ \d+"/, id);
    assert.ok(TRILHAS.includes(DIAGRAMAS[id].trilha), `${id}: trilha`);
  }
  assert.equal(diagrama("nao-existe"), "");
});

test("todo diagrama tem rótulo para leitor de tela e versão em texto", () => {
  for (const id of IDS) {
    const html = diagrama(id);
    const rotulo = html.match(/<svg [^>]*aria-label="([^"]+)"/);
    assert.ok(rotulo, `${id}: sem aria-label`);
    assert.match(html, /<svg [^>]*role="img"/, id);
    const texto = html.match(/<details class="dg-texto"><summary>[^<]+<\/summary>([\s\S]*?)<\/details>/);
    assert.ok(texto && texto[1].replace(/<[^>]+>/g, "").trim().length > 40, `${id}: sem versão em texto`);
    // Tudo o que está escrito nas caixas do desenho tem de estar também na versão em texto.
    const caixas = [...html.matchAll(/<text[^>]*>([\s\S]*?)<\/text>/g)].map((m) =>
      [...m[1].matchAll(/<tspan[^>]*>([^<]*)<\/tspan>/g)].map((t) => t[1]).join(" "),
    );
    assert.ok(caixas.length >= 4, `${id}: poucas caixas`);
    const noTexto = texto[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    for (const c of caixas) {
      for (const palavra of c.split(" ").filter((p) => p.length > 4)) {
        assert.ok(noTexto.includes(palavra), `${id}: "${palavra}" está no desenho e não na versão em texto`);
      }
    }
    assert.doesNotMatch(html, /undefined|NaN|\[object/, id);
  }
});

test("todo diagrama cita fonte com arquivo, página e tipo", () => {
  const tipos = ["slide", "artigo", "exercicio"];
  for (const id of IDS) {
    const fontes = DIAGRAMAS[id].fontes;
    assert.ok(Array.isArray(fontes) && fontes.length >= 1, `${id}: sem fontes`);
    for (const f of fontes) {
      assert.ok(f.arquivo, `${id}: sem arquivo`);
      assert.ok(Number.isInteger(f.pagina) && f.pagina >= 1, `${id}: página`);
      assert.ok(tipos.includes(f.tipo), `${id}: tipo ${f.tipo}`);
    }
    assert.match(diagrama(id), /class="fonte"[^>]*>Fonte: /, id);
    assert.ok(diagrama(id).includes(fontes[0].arquivo), id);
  }
});

test("nenhuma linha de texto estoura a caixa em que está (estimativa pela largura média da letra)", () => {
  let verificadas = 0;
  for (const id of IDS) {
    const html = diagrama(id);
    for (const g of html.matchAll(/<g><rect class="dg-caixa[^"]*" x="([\d.]+)" y="[\d.]+" width="([\d.]+)"[^>]*><\/rect><text[^>]*font-size:([\d.]+)px[^>]*>([\s\S]*?)<\/text><\/g>/g)) {
      const [, , largura, tam, conteudo] = g;
      for (const t of conteudo.matchAll(/<tspan[^>]*>([^<]*)<\/tspan>/g)) {
        const estimada = t[1].length * Number(tam) * 0.56;
        assert.ok(estimada <= Number(largura) - 6, `${id}: "${t[1]}" (${estimada.toFixed(0)}) não cabe em ${largura}`);
        verificadas++;
      }
    }
  }
  assert.ok(verificadas > 80, "o teste não encontrou as caixas");
});

test("as fontes apontam para páginas que existem no material (quando o material está presente)", (t) => {
  const pasta = new URL("../material-texto/", import.meta.url);
  if (!existsSync(pasta)) return t.skip("material-texto/ não está versionado");
  for (const id of IDS) {
    for (const f of DIAGRAMAS[id].fontes) {
      const arq = new URL(`${f.arquivo}.txt`, pasta);
      assert.ok(existsSync(arq), `${id}: ${f.arquivo}.txt não existe`);
      assert.ok(readFileSync(arq, "utf8").includes(`=== p${f.pagina} ===`), `${id}: ${f.arquivo} sem a página ${f.pagina}`);
    }
  }
});

test("o texto vindo dos dados é escapado no SVG", () => {
  DIAGRAMAS.__teste = {
    titulo: "T <b>",
    trilha: "fc",
    legenda: "L",
    fontes: [{ arquivo: "X", pagina: 1, tipo: "slide" }],
    blocos: [{ tipo: "fluxo", passos: [{ txt: "A <script>" }, { txt: "B & C" }] }],
  };
  const html = diagrama("__teste");
  delete DIAGRAMAS.__teste;
  assert.doesNotMatch(html, /<script>|<b>/);
  assert.match(html, /B &amp; C/);
});

test("as lacunas e ressalvas declaradas aparecem no texto e no rótulo do diagrama a que pertencem", () => {
  const lacunas = {
    "gmfcs-niveis": [/repete no nível II a frase do nível I/, /não associa nenhum nível a uma repercussão nutricional/],
    "via-alimentacao-algoritmo": [/NPT .* Não que leva à SNE.*não está desenhada/],
    "prematuro-transicao-vias": [/não diz em qual etapa a fortificação começa/, /não há seta da etapa 3/],
    "atresia-kasai-transplante": [/Nenhum slide liga a cirrose ao transplante com uma seta/],
    "colestase-tcm-vitaminas": [/leitura da disposição da p\. 38/, /não ligam as recomendações específicas aos prejuízos/],
  };
  for (const [id, padroes] of Object.entries(lacunas)) {
    const html = diagrama(id);
    const texto = html.match(/<details class="dg-texto">([\s\S]*?)<\/details>/)[1].replace(/<[^>]+>/g, " ");
    const rotulo = html.match(/aria-label="([^"]+)"/)[1];
    for (const p of padroes) {
      assert.match(texto, p, `${id}: falta no texto`);
      assert.match(rotulo, p, `${id}: falta no aria-label`);
    }
  }
});

test("só há seta entre blocos onde o slide a sustenta (ligar: false desliga)", () => {
  const setasEntreBlocos = (id) => {
    const blocos = DIAGRAMAS[id].blocos;
    return blocos.slice(0, -1).filter((b) => b.ligar !== false && b.tipo !== "paineis").length;
  };
  // sem seta: fortificação/sonda/prontidão, cirrose para transplante, prejuízos para recomendações
  assert.equal(setasEntreBlocos("prematuro-transicao-vias"), 0);
  assert.equal(setasEntreBlocos("atresia-kasai-transplante"), 0);
  assert.equal(setasEntreBlocos("colestase-tcm-vitaminas"), 1); // só má absorção para os prejuízos (p. 38)
  assert.equal(setasEntreBlocos("fc-tres-setas"), 1); // efeitos convergem para as deficiências (p. 35)
  // e o desenho obedece: o SVG do prematuro tem só as duas setas internas da cadeia 1-2-3
  const setas = (id) => (diagrama(id).match(/<path d="M [\d. -]+ L [\d. -]+ L [\d. -]+ Z"><\/path>/g) || []).length;
  assert.equal(setas("prematuro-transicao-vias"), 2);
  assert.equal(setas("atresia-kasai-transplante"), 3);
});
