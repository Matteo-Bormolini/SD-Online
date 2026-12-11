/* =====================================================================
   S.D — DENUNCIAR (componentes/denunciar/denunciar.js) · v0.9.6
   Botão + pop-up para o cliente (ou qualquer conta) avisar a S.D sobre um
   prestador ou uma avaliação. Lugares (os mais vistos pelo CLIENTE):
     perfil do prestador (visão do cliente) · cartão do prestador na busca ·
     "Ver detalhes" do orçamento · cada avaliação (página Avaliações).
   Uso:
     const b = SDDenunciar.botao({ alvoTipo: "prestador", alvoId: uid, alvoNome: "Eletro Silva" });
     lugar.append(b);                       // ou SDDenunciar.abrir({ ... })
   Dados: firebase/denuncias.js (baixado só ao enviar). Se o banco recusar
   (regras ainda não publicadas ou sem internet), oferece o e-mail da S.D.
   ===================================================================== */
(function () {
  "use strict";
  const SD = window.SD;
  if (!SD) { console.error("[S.D] denunciar.js: configuracoes/config.js é necessário."); return; }
  const esc = SD.esc;

  /* ---------- 1. TEXTOS E MOTIVOS ← MUDE AQUI (as chaves são as mesmas de firebase/denuncias.js) ---------- */
  const MOTIVOS = {
    prestador: ["golpe", "falso", "ofensa", "servico", "outro"],
    avaliacao: ["avaliacao", "ofensa", "falso", "outro"]
  };
  const NOMES = {
    golpe: "Golpe ou tentativa de golpe", falso: "Perfil falso ou dados de outra pessoa", ofensa: "Ofensa, ameaça ou assédio",
    servico: "Serviço não feito ou muito diferente do combinado", avaliacao: "Avaliação falsa ou ofensiva", outro: "Outro motivo"
  };
  const TEXTO = {
    titulo: (alvo) => (alvo.alvoTipo === "avaliacao" ? "Denunciar avaliação" : `Denunciar ${alvo.alvoNome || "prestador"}`),
    intro: "Conte o que aconteceu. A S.D analisa e pode suspender o perfil ou apagar a avaliação. Quem foi denunciado não vê o seu nome.",
    seguranca: "Não escreva senhas, números de cartão ou documentos. Em caso de crime ou risco, ligue 190.",
    ok: "Denúncia recebida. A S.D vai analisar. Obrigado por avisar.",
    jaFeita: "Não foi possível enviar pelo site agora (ou você já denunciou este item).",
    semLogin: "Entre na sua conta para denunciar pelo site, ou envie por e-mail:"
  };
  const MIN_TEXTO = 10, MAX_TEXTO = 1000;

  /* ---------- 2. APOIO ---------- */
  let cssPronto = false;
  function carregarCss() {
    if (cssPronto) return; cssPronto = true;
    const l = document.createElement("link"); l.rel = "stylesheet"; l.href = SD.caminho("componentes/denunciar/denunciar.css");
    document.head.append(l);
  }
  const moduloDados = () => import(new URL(SD.caminho("firebase/denuncias.js"), location.href).href);
  const emailSD = () => (SD.config.legal && SD.config.legal.email) || "";
  function linkEmail(alvo, motivo, texto) {
    const corpo = [`O que: ${alvo.alvoTipo === "avaliacao" ? "avaliação" : "prestador"} — ${alvo.alvoNome || ""} (código ${alvo.alvoId})`,
      `Motivo: ${NOMES[motivo] || "—"}`, "", "O que aconteceu:", texto || ""].join("\n");
    return `mailto:${emailSD()}?subject=${encodeURIComponent("Denúncia — S.D Serviços Digitais")}&body=${encodeURIComponent(corpo)}`;
  }

  /* ---------- 3. POP-UP ---------- */
  function abrir(alvo) {
    carregarCss();
    const logado = SD.logado();
    const d = document.createElement("dialog");
    d.className = "modal modal-largo dn-janela";
    d.setAttribute("aria-labelledby", "dn-titulo");
    const motivos = MOTIVOS[alvo.alvoTipo] || MOTIVOS.prestador;
    d.innerHTML = `
      <h2 id="dn-titulo">${esc(TEXTO.titulo(alvo))}</h2>
      <form class="dn-form" novalidate>
        <p class="dn-intro">${esc(TEXTO.intro)}</p>
        <fieldset class="dn-motivos">
          <legend>Motivo <span class="dn-obrig" aria-hidden="true">*</span></legend>
          ${motivos.map((m, i) => `<label class="dn-motivo"><input type="radio" name="dn-motivo" value="${m}"${i === 0 ? " required" : ""}> <span>${esc(NOMES[m])}</span></label>`).join("")}
          <span class="dn-erro" id="dn-motivo-erro"></span>
        </fieldset>
        <div class="dn-campo">
          <label for="dn-texto">O que aconteceu? <span class="dn-obrig" aria-hidden="true">*</span></label>
          <textarea id="dn-texto" rows="4" maxlength="${MAX_TEXTO}" required aria-describedby="dn-texto-dica dn-texto-erro"></textarea>
          <span class="dn-dica" id="dn-texto-dica">${esc(TEXTO.seguranca)}</span>
          <span class="dn-erro" id="dn-texto-erro"></span>
        </div>
        <div class="dn-resultado" role="status" aria-live="polite"></div>
        <div class="modal-acoes">
          <button type="button" class="btn" data-dn="cancelar">Cancelar</button>
          <button type="submit" class="btn btn-perigo" data-dn="enviar">Enviar denúncia</button>
        </div>
      </form>`;
    document.body.append(d);
    const form = d.querySelector("form"), resultado = d.querySelector(".dn-resultado"), enviarBtn = d.querySelector('[data-dn="enviar"]');
    d.addEventListener("close", () => d.remove());
    d.querySelector('[data-dn="cancelar"]').addEventListener("click", () => d.close());
    // clique fora fecha (igual às outras janelas)
    d.addEventListener("click", (e) => {
      if (e.target !== d) return;
      const r = d.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
    });
    const planoB = (aviso, motivo, texto) => {
      resultado.className = "dn-resultado mensagem atencao";
      resultado.innerHTML = `${esc(aviso)} <a class="link" href="${esc(linkEmail(alvo, motivo, texto))}">Enviar por e-mail (${esc(emailSD())})</a>`;
    };
    if (!logado) planoB(TEXTO.semLogin, "", "");

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const motivo = (form.querySelector('input[name="dn-motivo"]:checked') || {}).value || "";
      const texto = d.querySelector("#dn-texto").value.trim();
      d.querySelector("#dn-motivo-erro").textContent = motivo ? "" : "Escolha o motivo.";
      d.querySelector("#dn-texto-erro").textContent = texto.length >= MIN_TEXTO ? "" : `Escreva pelo menos ${MIN_TEXTO} caracteres.`;
      if (!motivo) { form.querySelector('input[name="dn-motivo"]').focus(); return; }
      if (texto.length < MIN_TEXTO) { d.querySelector("#dn-texto").focus(); return; }
      if (!logado) { planoB(TEXTO.semLogin, motivo, texto); return; }
      enviarBtn.disabled = true; enviarBtn.textContent = "Enviando…";
      try {
        const M = await moduloDados();
        await M.enviar({ alvoTipo: alvo.alvoTipo, alvoId: alvo.alvoId, alvoNome: alvo.alvoNome, motivo, texto });
        form.querySelectorAll("fieldset, .dn-campo, .dn-intro").forEach((x) => { x.hidden = true; });
        resultado.className = "dn-resultado mensagem sucesso";
        resultado.textContent = TEXTO.ok;
        enviarBtn.remove();
        d.querySelector('[data-dn="cancelar"]').textContent = "Fechar";
      } catch (erro) {
        console.warn("[S.D] Denúncia não enviada pelo site:", erro.code || erro);
        // v0.9.7: já denunciou este alvo · limite de denúncias do dia → aviso claro (sem plano B por e-mail)
        if (erro && (erro.code === "JA_DENUNCIADO" || erro.code === "COTA_EXCEDIDA")) {
          resultado.className = "dn-resultado mensagem atencao";
          resultado.textContent = erro.code === "JA_DENUNCIADO"
            ? "Você já denunciou isto. A equipe da S.D está analisando: não precisa enviar de novo."
            : "Você chegou ao limite de denúncias de hoje (proteção contra abuso). Se for urgente, escreva para o e-mail da S.D ou, em caso de crime, ligue 190.";
          enviarBtn.disabled = false; enviarBtn.textContent = "Enviar denúncia";
          return;
        }
        planoB(TEXTO.jaFeita, motivo, texto);
        enviarBtn.disabled = false; enviarBtn.textContent = "Enviar denúncia";
      }
    });
    d.showModal();
    return d;
  }

  /* ---------- 4. BOTÃO PRONTO ---------- */
  function botao(alvo, { texto = "Denunciar", classe = "" } = {}) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `btn btn-pequeno btn-denunciar ${classe}`.trim();
    b.innerHTML = `${(SD.icones && SD.icones.bandeira) || ""}<span>${esc(texto)}</span>`;
    if (alvo.alvoNome) b.setAttribute("aria-label", `${texto}: ${alvo.alvoNome}`);
    b.addEventListener("click", () => abrir(alvo));
    return b;
  }

  window.SDDenunciar = Object.freeze({ abrir, botao, NOMES });
})();
