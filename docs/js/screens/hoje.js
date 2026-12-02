/* Tela Hoje: a etapa sugerida (ou a escolhida) e as missões dela, com ou sem data de prova. */

import { ler, mudar } from "../store.js";
import { diaISO, diasParaProva } from "../clock.js";
import { streak } from "../xp.js";
import { contagemHoje } from "../srs.js";
import { cardsDoModulo, etapaAtual, etapaPorId } from "../content.js";
import { esc, rico, selo, ICONE, anunciar } from "../ui.js";
import { TRILHA_PADRAO, temData } from "../config.js";

/** A etapa a mostrar: a que a estudante escolheu à mão, se o id ainda existir
    (o conteúdo pode ter sido editado); senão a sugerida. Nunca devolve undefined,
    nem com o estado vazio (aba anônima grava e devolve vazio na leitura seguinte). */
export function etapaEscolhida(c, estado) {
  const manual = estado?.prefs?.etapaManual;
  return (manual && etapaPorId(c, manual)) || etapaAtual(c, estado);
}

/** Quantas etapas ainda têm lição pendente. */
function etapasRestantes(c, estado) {
  const licoes = estado?.licoes || {};
  return c.etapas.filter((e) => (e.modulos || []).some((m) => !licoes[m]?.concluida)).length;
}

/** Só aritmética do que a estudante informou: etapas que faltam e dias que faltam.
    Sem data devolve null. Com a prova hoje ou já passada não divide por nada. */
export function ritmoSugerido(c, estado) {
  const dias = diasParaProva();
  if (dias === null) return null;
  const etapas = etapasRestantes(c, estado);
  let texto;
  if (etapas === 0) texto = "Todas as lições já estão feitas.";
  else if (dias < 0) texto = "A data da prova que você informou já passou.";
  else if (dias === 0) texto = `A prova é hoje; ${etapas === 1 ? "falta 1 etapa" : `faltam ${etapas} etapas`}.`;
  else {
    const passo = Math.max(1, Math.round(dias / etapas));
    const eta = etapas === 1 ? "falta 1 etapa" : `faltam ${etapas} etapas`;
    texto = `${eta[0].toUpperCase()}${eta.slice(1)} em ${dias} ${dias === 1 ? "dia" : "dias"}: uma a cada ${passo} ${passo === 1 ? "dia" : "dias"}.`;
  }
  return { etapas, dias, texto };
}

/** Quanto de uma missão já foi feito. Devolve {feito, alvo}. */
export function progressoMissao(c, m, e = ler()) {
  if (m.tipo === "licoes") {
    const alvo = m.modulos.length;
    return { feito: m.modulos.filter((id) => e.licoes[id]?.concluida).length, alvo };
  }
  if (m.tipo === "questoes") {
    // Pré-teste conta só as questões marcadas como pré-teste; responder as de treino não fecha a missão.
    const lista = c.questoes.filter((q) => (m.modulos || []).includes(q.modulo) && (!m.preteste || q.preteste));
    const respondidas = lista.filter((q) => e.questoes[q.id]?.tentativas?.length).length;
    return { feito: Math.min(respondidas, m.alvo), alvo: m.alvo };
  }
  if (m.tipo === "cards") {
    const hoje = diaISO();
    // Só os cards dos módulos da missão (o da etapa); sem `modulos`, vale qualquer card, como antes.
    const dela = m.modulos ? new Set(cardsDoModulo(c, m.modulos).map((f) => f.id)) : null;
    const feitos = Object.entries(e.cards).filter(
      ([id, s]) => (!dela || dela.has(id)) && s && s.ultima && diaISO(new Date(s.ultima)) === hoje,
    ).length;
    return { feito: Math.min(feitos, m.alvo), alvo: m.alvo };
  }
  if (m.tipo === "calculo") {
    const feitos = (m.calculos || []).filter((id) => (e.chefoes["calc:" + id]?.resolvidos || 0) > 0).length;
    return { feito: feitos, alvo: (m.calculos || []).length };
  }
  if (m.tipo === "jogo") {
    const r = e.chefoes["jogo:" + m.jogo]?.rodadas || 0;
    return { feito: Math.min(r, m.alvo), alvo: m.alvo };
  }
  if (m.tipo === "chefao") {
    const t = (e.chefoes[m.chefao]?.tentativas || []).length;
    return { feito: t ? 1 : 0, alvo: 1 };
  }
  if (m.tipo === "feynman") {
    const feitos = (m.modulos || []).filter((id) => (e.feynman[id]?.texto || "").trim().length > 40).length;
    return { feito: feitos, alvo: (m.modulos || []).length };
  }
  return { feito: e.missoes[m.id] ? 1 : 0, alvo: 1 };
}

export async function desenhar(raiz, { c, args }) {
  const e = ler();
  const etapa = etapaEscolhida(c, e);
  const idx = c.etapas.indexOf(etapa);
  const liberados = c.modulos.filter((m) => m.disponivel).map((m) => m.id);
  const cont = contagemHoje(cardsDoModulo(c, liberados));
  const dias = streak();
  const ritmo = ritmoSugerido(c, e);
  const tudoFeito = etapasRestantes(c, e) === 0;
  const modulosFeitos = c.modulos.filter((m) => e.licoes[m.id]?.concluida).length;

  const missoes = (etapa.missoes || []).map((m) => ({ ...m, ...progressoMissao(c, m, e) }));
  const feitas = missoes.filter((m) => m.feito >= m.alvo).length;

  const quartoMedidor = temData()
    ? (() => {
        const f = diasParaProva();
        return `<div class="medidor"><div class="rot">Falta</div><div class="val">${f < 0 ? "—" : f}</div><div class="obs">${f < 0 ? "a prova já passou" : f === 0 ? "é hoje" : f === 1 ? "dia para a prova" : "dias para a prova"}</div></div>`;
      })()
    : `<div class="medidor"><div class="rot">Módulos</div><div class="val">${modulosFeitos}<span style="font-size:1rem;color:var(--tinta-fraca)">/${c.modulos.length}</span></div><div class="obs">concluídos</div></div>`;

  raiz.dataset.trilha = etapa.trilha || TRILHA_PADRAO;
  raiz.innerHTML = `
    <section aria-labelledby="t-hoje">
      <p class="olho">Etapa ${idx + 1} de ${c.etapas.length}</p>
      <h1 id="t-hoje">${esc(etapa.titulo)}</h1>
      <details class="foco-etapa">
        <summary>Ver o foco da etapa</summary>
        <p style="color:var(--tinta-fraca);margin-top:.4rem">${rico(etapa.foco)}</p>
      </details>
      ${ritmo ? `<p class="fonte" style="margin:.25rem 0 0">${esc(ritmo.texto)}</p>` : ""}

      <div class="medidores medidores-4" style="margin:1rem 0">
        <div class="medidor"><div class="rot">Missões</div><div class="val">${feitas}<span style="font-size:1rem;color:var(--tinta-fraca)">/${missoes.length}</span></div><div class="obs">da etapa</div></div>
        <div class="medidor"><div class="rot">Vencem hoje</div><div class="val">${cont.vencidos}</div><div class="obs">${cont.novos} novos</div></div>
        <div class="medidor"><div class="rot">Sequência</div><div class="val">${dias}</div><div class="obs">${dias === 1 ? "dia" : "dias"} seguidos</div></div>
        ${quartoMedidor}
      </div>

      ${
        tudoFeito
          ? `<div class="aviso-local">Você terminou todas as lições. Siga para os <a href="#/chefao">chefões</a> e para o <a href="#/erros">caderno de erros</a>.</div>`
          : ""
      }
      ${lembreteDeBackup(e)}

      <div class="cartao">
        <div class="linha-entre" style="margin-bottom:.4rem">
          <h2 style="margin:0">Missões da etapa</h2>
          <span class="fonte">${feitas} de ${missoes.length}</span>
        </div>
        <ul class="missoes">
          ${missoes.map(cartaoMissao).join("")}
        </ul>
      </div>

      <div class="secao-titulo"><h2>Outra etapa</h2></div>
      <div class="flex-chips" role="group" aria-label="Escolher a etapa">
        ${c.etapas
          .map(
            (et, i) =>
              `<button class="btn btn-pequeno${i === idx ? " btn-forte" : ""}" data-etapa="${esc(et.id)}" type="button">${esc(et.titulo)}</button>`,
          )
          .join("")}
        ${e.prefs.etapaManual ? `<button class="btn btn-pequeno" data-etapa="auto" type="button">Voltar à sugerida</button>` : ""}
      </div>

      ${secaoFaltarTempo(etapa, e.prefs.cortarC)}

      <p class="rodape">Todo o conteúdo vem dos slides da disciplina. <a href="#/config">Exportar ou importar progresso</a></p>
    </section>`;

  for (const b of raiz.querySelectorAll("[data-etapa]")) {
    b.addEventListener("click", () => {
      const v = b.dataset.etapa;
      mudar((st) => {
        st.prefs.etapaManual = v === "auto" ? null : v;
      });
      location.hash = "#/hoje";
      desenhar(raiz, { c, args });
    });
  }

  const corte = raiz.querySelector("#cortar-c");
  corte.addEventListener("change", () => {
    mudar((st) => {
      st.prefs.cortarC = corte.checked;
    });
    anunciar(corte.checked ? "Conteúdo complementar escondido." : "Conteúdo complementar visível.");
    desenhar(raiz, { c, args });
  });
}

/** "Se faltar tempo": o `cortar` da etapa aberta (o que largar primeiro, escrito etapa a etapa)
    e o interruptor que esconde o conteúdo complementar. Sem `cortar`, cai na regra geral. */
export function secaoFaltarTempo(etapa, cortarC) {
  const texto = etapa?.cortar
    ? rico(etapa.cortar)
    : `A ordem de corte dos slides é: primeiro os itens ${selo("C")} complementares, depois os ${selo("I")} importantes. Os ${selo("E")} essenciais nunca saem.`;
  return `<div class="secao-titulo"><h2>Se faltar tempo</h2></div>
      <div class="cartao">
        <p style="margin:0 0 .5rem">${texto}</p>
        <label style="display:flex;gap:.5rem;align-items:flex-start;font-size:.92rem">
          <input type="checkbox" id="cortar-c" ${cortarC ? "checked" : ""} style="margin-top:.25rem" />
          <span>Esconder o conteúdo complementar das lições, questões e cards${cortarC ? " <b>(ligado)</b>" : ""}</span>
        </label>
      </div>`;
}

/** Depois que já há trabalho feito, lembra de guardar um arquivo — uma vez por dia. */
function lembreteDeBackup(e) {
  const ultimo = Number(e.prefs && e.prefs.ultimoExport) || 0;
  const horas = (Date.now() - ultimo) / 36e5;
  if ((e.xp || 0) < 120 || horas < 20) return "";
  return `<div class="cartao" style="border-style:dashed">
    <p style="margin:0;font-size:.93rem">${
      ultimo ? "Já faz um dia desde o último backup." : "Você já tem progresso salvo aqui."
    } Guarde um arquivo, para não depender só deste navegador.
    <a href="#/config">Exportar progresso</a></p>
  </div>`;
}

function cartaoMissao(m) {
  const pronta = m.feito >= m.alvo;
  const progresso = m.alvo > 1 ? ` <span class="fonte">${m.feito}/${m.alvo}</span>` : "";
  return `<li><a class="missao${pronta ? " feita" : ""}" href="${esc(m.rota)}">
    <span class="missao-caixa">${ICONE.check}</span>
    <span class="missao-txt"><b>${esc(m.titulo)}${progresso}</b><small>${rico(m.desc)}</small></span>
    <span class="missao-seta">${ICONE.seta}</span>
  </a></li>`;
}
