/* As trilhas do curso. Caminho reto no celular, sinuoso no desktop.
   Nada é bloqueado de verdade: o nó mostra o que ficou para trás. */

import { ler } from "../store.js";
import { esc, selo } from "../ui.js";
import { TRILHAS, TRILHA_PADRAO, trilhaPorId } from "../config.js";

const PASSO = 84;
const RAIO = 19;

/** Posições dos nós. amp = 0 no celular (coluna reta). */
export function pontos(n, { amp = 0, x0 = 34, y0 = 34, passo = PASSO } = {}) {
  return Array.from({ length: n }, (_, i) => ({
    x: x0 + amp * Math.sin(i * 0.85),
    y: y0 + i * passo,
  }));
}

/** Quebra o título em até duas linhas: um texto SVG não quebra sozinho, e os títulos
    mais longos saíam cortados na borda do celular. */
export function quebrar(texto, max = 38) {
  const palavras = String(texto).split(/\s+/);
  const linhas = [""];
  for (const w of palavras) {
    const atual = linhas[linhas.length - 1];
    if (!atual || (atual + " " + w).length <= max || linhas.length === 2) {
      linhas[linhas.length - 1] = atual ? atual + " " + w : w;
    } else linhas.push(w);
  }
  return linhas;
}

/** Caminho suave passando pelos pontos. */
export function caminho(pts) {
  if (pts.length < 2) return "";
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const my = (a.y + b.y) / 2;
    d += ` C ${a.x} ${my}, ${b.x} ${my}, ${b.x} ${b.y}`;
  }
  return d;
}

export function situacao(c, mod, e = ler()) {
  const l = e.licoes[mod.id];
  if (!mod.disponivel) return "futuro";
  if (l?.concluida) return "dominado";
  if (l?.blocosVistos?.length) return "andamento";
  // Sem dia de calendário não existe atraso: o que não foi feito ainda é só "novo".
  return "novo";
}

function trilhaSVG(c, trilhaId, mods, amp) {
  const e = ler();
  const pts = pontos(mods.length, { amp, x0: amp ? 120 : 34 });
  const alt = (pts[pts.length - 1]?.y || 0) + 44;
  const feitos = mods.filter((m) => e.licoes[m.id]?.concluida).length;
  const total = mods.length;
  const nos = mods
    .map((m, i) => {
      const p = pts[i];
      const st = situacao(c, m, e);
      const tx = p.x + RAIO + 14;
      const extra =
        st === "futuro"
          ? m.chega
          : st === "dominado"
            ? "concluída"
            : st === "andamento"
              ? "em andamento"
              : `${m.duracao_min} min`;
      const linhas = quebrar(m.titulo);
      const y0 = linhas.length === 2 ? p.y - 14 : p.y - 7;
      const ySub = linhas.length === 2 ? p.y + 17 : p.y + 10;
      return `<g class="no ${st}" role="listitem">
        <a href="${m.disponivel ? `#/licao/${esc(m.id)}` : "#/hoje"}" aria-label="${esc(m.id)} ${esc(m.titulo)} — ${esc(extra)}">
          <circle class="no-circ" cx="${p.x}" cy="${p.y}" r="${RAIO}"></circle>
          <text class="no-id" x="${p.x}" y="${p.y}">${esc(m.id)}</text>
          <text class="no-txt" x="${tx}" y="${y0}">${linhas.map((l, k) => `<tspan x="${tx}" dy="${k ? 15 : 0}">${esc(l)}</tspan>`).join("")}</text>
          <text class="no-sub" x="${tx}" y="${ySub}"><tspan class="no-pri pri-${esc(m.prioridade)}">${esc(m.prioridade)}</tspan> · ${esc(extra)}</text>
        </a>
      </g>`;
    })
    .join("");

  return `<div class="cartao trilha" data-trilha="${esc(trilhaId)}">
    <div class="linha-entre" style="margin-bottom:.6rem">
      <h2 style="margin:0">${esc(trilhaPorId(trilhaId).titulo)}</h2>
      <span class="fonte">${feitos}/${total} lições</span>
    </div>
    <div class="barra" style="margin-bottom:.8rem"><i style="width:${total ? (feitos / total) * 100 : 0}%"></i></div>
    <svg class="trilha-svg" viewBox="0 0 ${amp ? 560 : 360} ${alt}" role="list"
         aria-label="${esc(trilhaPorId(trilhaId).titulo)}: ${esc(trilhaPorId(trilhaId).sub)}">
      <path class="trilha-caminho" d="${caminho(pts)}"></path>
      ${nos}
    </svg>
  </div>`;
}

export async function desenhar(raiz, { c }) {
  const porTrilha = TRILHAS.map((t) => [t.id, c.modulos.filter((m) => m.trilha === t.id)]);
  const mq = window.matchMedia("(min-width: 48rem)");

  const pintar = () => {
    const amp = mq.matches ? 70 : 0;
    raiz.dataset.trilha = TRILHA_PADRAO;
    raiz.innerHTML = `
      <h1>Trilhas</h1>
      <p style="color:var(--tinta-fraca)">${selo("E")} essencial · ${selo("I")} importante · ${selo("C")} complementar. Você pode seguir a ordem que quiser: todos os módulos estão abertos.</p>
      ${porTrilha.map(([id, mods]) => trilhaSVG(c, id, mods, amp)).join("")}
      <div class="cartao">
        <div class="linha-entre"><h2 style="margin:0">Chefões</h2><span class="fonte">simulados cronometrados</span></div>
        <p style="margin:.35rem 0 .6rem;color:var(--tinta-fraca);font-size:.93rem">No fim de cada trilha há um simulado com o gabarito só no final — e, na véspera, o Chefão Final com as quatro trilhas misturadas.</p>
        <div class="acoes" style="margin:0"><a class="btn btn-forte" href="#/chefao">Ver os chefões</a></div>
      </div>
      <div class="cartao">
        <div class="linha-entre"><h2 style="margin:0">Pontos de atenção</h2><span class="fonte">onde os slides não fecham</span></div>
        <p style="margin:.35rem 0 .6rem;color:var(--tinta-fraca);font-size:.93rem">Os pontos em que os slides trazem dois números ou duas leituras para a mesma coisa, com os dois lados e a página de cada um.</p>
        <div class="acoes" style="margin:0"><a class="btn" href="#/atencao">Ver a lista</a></div>
      </div>
      <div class="cartao">
        <div class="linha-entre"><h2 style="margin:0">Mini-jogos</h2><span class="fonte">rodadas de 2 a 5 minutos</span></div>
        <p style="margin:.35rem 0 .6rem;color:var(--tinta-fraca);font-size:.93rem">Pegadinha ou não?, Qual é o número?, Ligar colunas e Monte o caso — para quando não der para sentar e estudar uma lição inteira.</p>
        <div class="acoes" style="margin:0"><a class="btn" href="#/jogos">Ver os mini-jogos</a></div>
      </div>`;
  };

  pintar();
  const aoMudarLargura = () => pintar();
  mq.addEventListener("change", aoMudarLargura);
  return () => mq.removeEventListener("change", aoMudarLargura);
}
