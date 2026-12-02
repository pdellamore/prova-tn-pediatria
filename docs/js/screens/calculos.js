/* Cálculos: primeiro o exemplo resolvido passo a passo, depois casos
   com números sorteados dentro das faixas dos slides. */

import { ler, mudar } from "../store.js";
import { ganhar, darBadge } from "../xp.js";
import { esc, rico, selo, caixaFonte, anunciar, bip, atencao } from "../ui.js";
import { conteudo } from "../content.js";
import * as estatura_pc from "../calc/estatura_pc.js";
import * as energia_pc from "../calc/energia_pc.js";
import * as schofield from "../calc/schofield.js";
import * as cetogenica from "../calc/cetogenica.js";
import * as classifica_prematuro from "../calc/classifica_prematuro.js";
import * as metas_prematuro from "../calc/metas_prematuro.js";
import * as enzimas_fc from "../calc/enzimas_fc.js";
import * as sal_fc from "../calc/sal_fc.js";
import * as corte_fc from "../calc/corte_fc.js";
import * as sodio_ascite from "../calc/sodio_ascite.js";
import * as tcm_colestase from "../calc/tcm_colestase.js";
import { TRILHA_PADRAO } from "../config.js";

const CALCS = {
  estatura_pc,
  energia_pc,
  schofield,
  cetogenica,
  classifica_prematuro,
  metas_prematuro,
  enzimas_fc,
  sal_fc,
  corte_fc,
  sodio_ascite,
  tcm_colestase,
};

export async function desenhar(raiz, { args }) {
  const id = args[0];
  if (!id || !CALCS[id]) return indice(raiz);
  const c = await conteudo();
  return umCalculo(raiz, CALCS[id], c.ambiguidades);
}

function indice(raiz) {
  const e = ler();
  raiz.dataset.trilha = TRILHA_PADRAO;
  raiz.innerHTML = `<section>
    <h1>Cálculos</h1>
    <p style="color:var(--tinta-fraca)">Cada um abre com um exemplo resolvido e depois sorteia casos novos dentro das faixas dos slides.</p>
    <div class="pilha">
      ${Object.values(CALCS)
        .map((m) => {
          const feitos = e.chefoes["calc:" + m.meta.id]?.resolvidos || 0;
          const seguidas = e.chefoes["calc:" + m.meta.id]?.seguidas || 0;
          return `<a class="cartao" href="#/calculos/${esc(m.meta.id)}" style="text-decoration:none;color:inherit;display:block" data-trilha="${esc(m.meta.trilha)}">
            <div class="linha-entre">
              <h2 style="margin:0">${esc(m.meta.titulo)} ${selo(m.meta.prioridade)}</h2>
              <span class="fonte">${feitos ? `${feitos} ${feitos === 1 ? "resolvido" : "resolvidos"}` : "não começou"}</span>
            </div>
            <p style="margin:.3rem 0 0;color:var(--tinta-fraca);font-size:.93rem">${esc(m.meta.descricao)}</p>
            ${seguidas >= 3 ? `<p class="fonte" style="margin:.3rem 0 0">sequência atual: ${seguidas}</p>` : ""}
          </a>`;
        })
        .join("")}
    </div>
  </section>`;
}

function campo(cp, valor) {
  if (cp.tipo === "select") {
    return `<div class="campo"><label for="c-${cp.id}">${esc(cp.rot)}</label>
      <select id="c-${cp.id}" data-campo="${cp.id}">${cp.opcoes
        .map(([v, r]) => `<option value="${esc(v)}"${String(valor) === v ? " selected" : ""}>${esc(r)}</option>`)
        .join("")}</select></div>`;
  }
  return `<div class="campo"><label for="c-${cp.id}">${esc(cp.rot)}</label>
    <input id="c-${cp.id}" data-campo="${cp.id}" type="number" inputmode="decimal" step="${cp.passo || "any"}" value="${valor ?? ""}" /></div>`;
}

function umCalculo(raiz, m, ambiguidades = {}) {
  raiz.dataset.trilha = m.meta.trilha;
  let modo = "exemplo";
  let caso = null;

  function pintar() {
    raiz.innerHTML = `<section>
      <p class="olho"><a href="#/calculos" style="color:inherit;text-decoration:none">← Cálculos</a></p>
      <h1>${esc(m.meta.titulo)} ${selo(m.meta.prioridade)}</h1>
      <div class="flex-chips" style="margin:.6rem 0 1rem" role="tablist">
        <button class="btn btn-pequeno${modo === "exemplo" ? " btn-forte" : ""}" type="button" data-modo="exemplo">Exemplo resolvido</button>
        <button class="btn btn-pequeno${modo === "pratica" ? " btn-forte" : ""}" type="button" data-modo="pratica">Praticar</button>
        <button class="btn btn-pequeno${modo === "livre" ? " btn-forte" : ""}" type="button" data-modo="livre">Calcular do zero</button>
      </div>
      ${atencao(ambiguidades[m.meta.ambiguidade])}
      <div id="corpo"></div>
    </section>`;
    for (const b of raiz.querySelectorAll("[data-modo]")) {
      b.addEventListener("click", () => {
        modo = b.dataset.modo;
        caso = null;
        pintar();
      });
    }
    const corpo = raiz.querySelector("#corpo");
    if (modo === "exemplo") exemplo(corpo);
    else if (modo === "pratica") pratica(corpo);
    else livre(corpo);
  }

  function solucaoHTML(sol) {
    return `<ol class="passos">${sol.passos.map((p) => `<li>${p}</li>`).join("")}</ol>
      <div class="resultado"><span class="numerao">${esc(sol.rotulo)}</span><p style="margin:.2rem 0 0">${esc(sol.detalhe)}</p></div>`;
  }

  function exemplo(corpo) {
    const sol = m.resolver(m.exemplo.dados);
    corpo.innerHTML = `<div class="cartao">
      <p class="olho">Dados do exemplo</p>
      <ul style="margin:.2rem 0 .8rem">${m.campos
        .map((cp) => `<li>${esc(cp.rot)}: <b>${esc(rotuloValor(cp, m.exemplo.dados[cp.id]))}</b></li>`)
        .join("")}</ul>
      ${solucaoHTML(sol)}
      ${m.exemplo.nota ? `<p class="fonte" style="margin-top:.6rem">${esc(m.exemplo.nota)}</p>` : ""}
      ${caixaFonte(m.meta.fonte)}
      <div class="acoes"><button class="btn btn-forte" type="button" data-ir="pratica">Agora um caso novo</button></div>
    </div>`;
    corpo.querySelector("[data-ir]").addEventListener("click", () => {
      modo = "pratica";
      pintar();
    });
  }

  function pratica(corpo) {
    caso ||= m.gerarCaso();
    const temAlternativas = typeof m.alternativas === "function";
    corpo.innerHTML = `<div class="cartao">
      <p class="olho">Caso sorteado</p>
      <ul style="margin:.2rem 0 .9rem">${m.campos
        .filter((cp) => rotuloValor(cp, caso[cp.id]) !== "—")
        .map((cp) => `<li>${esc(cp.rot)}: <b>${esc(rotuloValor(cp, caso[cp.id]))}</b></li>`)
        .join("")}</ul>
      ${
        temAlternativas
          ? `<p style="font-weight:600">Qual é a classificação?</p>
             <ul class="alternativas">${m
               .alternativas(caso)
               .map((a, i) => `<li><button class="alt" type="button" data-alt="${esc(a)}"><span class="alt-letra">${"ABCDE"[i]}</span><span>${esc(a)}</span></button></li>`)
               .join("")}</ul>`
          : `<div class="campos"><div class="campo"><label for="resp">Sua resposta</label>
             <input id="resp" type="text" inputmode="decimal" placeholder="só o número" /></div></div>
             <div class="acoes"><button class="btn btn-forte" id="conferir" type="button">Conferir</button></div>`
      }
      <div id="eco"></div>
    </div>`;

    const eco = corpo.querySelector("#eco");
    const julgar = (resposta) => {
      const r = m.conferir(caso, resposta);
      const reg = "calc:" + m.meta.id;
      mudar((e) => {
        const c = (e.chefoes[reg] ||= { resolvidos: 0, acertos: 0, seguidas: 0, recorde: 0 });
        c.resolvidos += 1;
        if (r.ok) {
          c.acertos += 1;
          c.seguidas += 1;
          c.recorde = Math.max(c.recorde, c.seguidas);
        } else c.seguidas = 0;
      });
      const seguidas = ler().chefoes[reg].seguidas;
      if (r.ok) ganhar("calculo");
      if (seguidas >= 10) darBadge(`dez-seguidos-${m.meta.id}`);
      bip(r.ok ? "ok" : "erro");
      anunciar(r.ok ? "Acertou." : `Errou. O certo era ${r.esperado}.`);
      eco.innerHTML = `<div class="resposta ${r.ok ? "acerto" : "erro"}">
        <div class="veredito">${r.ok ? `Certo — ${esc(r.esperado)}` : `Era ${esc(r.esperado)}`}</div>
        ${solucaoHTML(r.solucao)}
        <p class="fonte" style="margin-top:.5rem">Sequência atual: ${seguidas}${seguidas >= 10 ? " 🏅" : ""}</p>
        <div class="acoes"><button class="btn btn-forte" id="outro" type="button">Outro caso</button>
        <a class="btn" href="#/calculos">Voltar</a></div>
      </div>`;
      eco.querySelector("#outro").addEventListener("click", () => {
        caso = m.gerarCaso();
        pratica(corpo);
      });
      eco.querySelector("#outro").focus();
    };

    for (const b of corpo.querySelectorAll("[data-alt]")) {
      b.addEventListener("click", () => {
        for (const x of corpo.querySelectorAll("[data-alt]")) x.disabled = true;
        julgar(b.dataset.alt);
      });
    }
    const btn = corpo.querySelector("#conferir");
    if (btn) {
      const entrada = corpo.querySelector("#resp");
      btn.addEventListener("click", () => julgar(entrada.value));
      entrada.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") julgar(entrada.value);
      });
    }
  }

  function livre(corpo) {
    corpo.innerHTML = `<div class="cartao">
      <div class="campos">${m.campos.map((cp) => campo(cp, m.exemplo.dados[cp.id])).join("")}</div>
      <div class="acoes"><button class="btn btn-forte" id="calc" type="button">Calcular</button></div>
      <div id="saida"></div>
      ${caixaFonte(m.meta.fonte)}
    </div>`;
    const rodar = () => {
      const dados = {};
      for (const el of corpo.querySelectorAll("[data-campo]")) {
        // Number("") é 0 e isFinite(0) é true: campo apagado viraria zero e daria resultado confiante.
        dados[el.dataset.campo] = el.type === "number" ? (el.value.trim() === "" ? NaN : Number(el.value)) : el.value;
      }
      const faltando = m.campos.some((cp) => cp.tipo !== "select" && !isFinite(dados[cp.id]));
      if (faltando) {
        corpo.querySelector("#saida").innerHTML = `<p class="fonte">Preencha os campos numéricos.</p>`;
        return;
      }
      const sol = m.resolver(dados);
      corpo.querySelector("#saida").innerHTML = solucaoHTML(sol);
    };
    corpo.querySelector("#calc").addEventListener("click", rodar);
    rodar();
  }

  pintar();
}

function rotuloValor(cp, v) {
  if (cp.tipo === "select") {
    const achado = cp.opcoes.find(([val]) => String(val) === String(v));
    return achado ? achado[1].replace(/\s*\(\d\)$/, "") : "—";
  }
  return String(v).replace(".", ",");
}

