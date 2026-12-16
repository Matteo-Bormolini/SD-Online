/* =====================================================================
   S.D — RODAPÉ (rodape/rodape.js)
   Monta o rodapé a partir de configuracoes/config.js (window.SD).
   Colunas: marca · Navegação · Baixe o app (v0.9.8: só aparece quando houver app publicado).
   Linha de baixo: © e os 4 documentos legais (canto direito, ocupa pouco espaço).
   Precisa de: <footer id="sd-rodape"></footer> na página.
   ===================================================================== */
(function () {
  "use strict";

  if (!window.SD) {
    console.error("[S.D] rodape.js: carregue configuracoes/config.js antes deste arquivo.");
    return;
  }
  const SD = window.SD;
  const I = SD.icones;
  const C = SD.config;

  /* ---------- 1. "BAIXE O APP" (não aparece dentro do app) ----------
     v0.9.8: sem selos "Em breve" (prometiam um app que ainda não existe).
     A coluna só aparece quando alguma loja tiver link (configuracoes/config.js → lojas.href).
     Cada loja mostra o SELO OFICIAL (arquivo em fotos/marca/lojas/); sem o arquivo, botão de texto. */
  function htmlLoja(l) {
    const texto = `${I.celular}<span>${SD.esc(l.nome)}</span>`;
    const selo = l.selo
      ? `<img class="loja-selo" src="${SD.esc(SD.caminho(l.selo))}" alt="" height="40" data-reserva="1">`
      : "";
    // Sem selo: o próprio texto visível é o nome (sem aria-label, que ficava diferente do que aparece)
    const nome = l.selo ? ` aria-label="${SD.esc(`Baixar na ${l.nome}`)}"` : "";
    return `<a class="loja${l.selo ? " com-selo" : ""}" href="${SD.esc(l.href)}" target="_blank" rel="noopener noreferrer"${nome}>${selo}<span class="loja-texto">${texto}</span></a>`;
  }

  function htmlLojas() {
    const publicadas = (C.lojas || []).filter((l) => l.href);
    if (SD.ehApp() || !publicadas.length) return "";
    return `<div class="rodape-lojas"><h2>Baixe o app</h2><div class="lojas">${publicadas.map(htmlLoja).join("")}</div></div>`;
  }

  // Selo carregou → esconde o texto; falhou → remove a imagem e fica o texto
  function ligarSelos(raiz) {
    raiz.querySelectorAll("img.loja-selo").forEach((img) => {
      const loja = img.closest(".loja");
      const ok = () => loja.classList.add("selo-ok");
      const falhou = () => { img.remove(); loja.classList.remove("com-selo"); };
      if (img.complete) { if (img.naturalWidth) ok(); else falhou(); }
      else { img.addEventListener("load", ok, { once: true }); img.addEventListener("error", falhou, { once: true }); }
    });
  }

  /* ---------- 2. MONTAGEM ---------- */
  function montar() {
    const alvo = document.getElementById("sd-rodape");
    if (!alvo) return;
    alvo.classList.add("rodape");

    const itens = C.rodapeLinks.map((id) => C.menu.find((m) => m.id === id)).filter(Boolean).filter(SD.itemVisivel);
    const documentos = (C.rodapeDocumentos || [])
      .map((d) => `<li><a href="${SD.esc(SD.caminho(d.href))}">${SD.esc(d.texto)}</a></li>`).join("");

    alvo.innerHTML = `
      <div class="rodape-conteudo">
        <div class="rodape-colunas">
          <div class="rodape-marca">
            <a class="marca" href="${SD.esc(SD.urlPagina("inicio"))}" aria-label="${SD.esc(C.nome)} — página inicial">${SD.logoHtml()}<span class="marca-texto" aria-hidden="true">Serviços<br>Digitais</span></a>
          </div>
          <nav aria-label="Navegação do rodapé">
            <h2>Navegação</h2>
            <ul>${itens.map((i) => `<li>${SD.linkMenu(i, false)}</li>`).join("")}</ul>
          </nav>
          ${htmlLojas()}
        </div>
        <p class="rodape-aviso"><strong>Suporte</strong> é exclusivo para erros e melhorias da plataforma. Não é canal de reclamação sobre prestadores ou clientes.</p>
        <div class="rodape-base">
          <span>© ${new Date().getFullYear()} ${SD.esc(C.nome)}</span>
          <nav aria-label="Políticas e termos"><ul class="rodape-documentos">${documentos}</ul></nav>
        </div>
      </div>`;
    ligarSelos(alvo);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montar);
  else montar();
})();
