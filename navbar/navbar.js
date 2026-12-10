/* =====================================================================
   S.D — NAVBAR (navbar/navbar.js)
   Monta a barra do topo a partir de configuracoes/config.js (window.SD),
   controla o tema claro/escuro (escolha salva) e o menu compacto.
   Itens do menu: visitante vê todos (com cadeado nos que pedem login);
   logado vê só os liberados para o seu tipo (seguranca/acesso.js).
   Precisa de: <header id="sd-navbar"></header> na página.
   ===================================================================== */
(function () {
  "use strict";

  if (!window.SD) {
    console.error("[S.D] navbar.js: carregue configuracoes/config.js antes deste arquivo.");
    return;
  }
  const SD = window.SD;
  const I = SD.icones;
  const SINO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg>';

  /* ---------- 1. MONTAR A BARRA ---------- */
  function montar() {
    const alvo = document.getElementById("sd-navbar");
    if (!alvo) return false;
    alvo.classList.add("navbar");

    const ehPerfil = SD.paginaAtual() === "perfil" ? ' aria-current="page"' : "";
    // Logado: o lugar do sino (avisos) já nasce aqui, para os botões não "pularem"
    // quando componentes/avisos/avisos.js terminar de carregar (v0.8.1).
    const sino = SD.logado()
      ? `<div class="sino-caixa" id="sd-sino-lugar"><button type="button" class="nav-btn sino-botao" id="sd-btn-avisos" aria-label="Avisos (carregando)" aria-busy="true">${SINO}</button></div>`
      : "";
    // v0.9.6 (celular): "Entrar" com texto; tema e "Sair" vão para dentro do menu (3 riscos),
    // para a barra ter no máximo 3 botões e nenhum ícone sem nome.
    const conta = SD.logado()
      ? `${sino}<a class="nav-btn" href="${SD.esc(SD.urlPerfil())}" aria-label="Meu perfil"${ehPerfil}>${I.usuario}<span class="rotulo-oculto-celular">Meu perfil</span></a>
         <a class="nav-btn nav-some-celular" href="${SD.esc(SD.urlPagina("sair"))}" aria-label="Sair da conta">${I.sair}<span class="rotulo-oculto-celular">Sair</span></a>`
      : `<a class="nav-btn" href="${SD.esc(SD.urlPagina("login"))}">${I.entrar}<span>Entrar</span></a>
         <a class="nav-btn nav-btn-destaque" href="${SD.esc(SD.urlPagina("cadastro"))}"><span>Criar conta</span></a>`;
    // Itens que só aparecem DENTRO do menu no celular (no computador ficam na barra)
    const extrasCelular = `
          <li class="menu-celular menu-celular-primeiro"><button type="button" class="menu-acao" data-tema-botao aria-pressed="false">${I.lua}<span>Tema escuro</span></button></li>
          ${SD.logado() ? `<li class="menu-celular"><a href="${SD.esc(SD.urlPagina("sair"))}">${I.sair}<span>Sair da conta</span></a></li>` : ""}`;

    alvo.innerHTML = `
      <a class="pular-conteudo" href="#conteudo">Pular para o conteúdo</a>
      <nav class="navbar-conteudo" aria-label="Navegação principal">
        <a class="marca" href="${SD.esc(SD.urlPagina("inicio"))}" aria-label="${SD.esc(SD.config.nome)} — página inicial">
          ${SD.logoHtml()}<span class="marca-texto" aria-hidden="true">Serviços<br>Digitais</span>
        </a>
        <ul class="menu" id="sd-menu">
          ${SD.config.menu.filter(SD.itemVisivel).map((item) => `<li>${SD.linkMenu(item, true)}</li>`).join("")}
          ${extrasCelular}
        </ul>
        <div class="nav-direita">
          <button type="button" class="nav-btn nav-some-celular" id="sd-btn-tema" aria-pressed="false" aria-label="Ativar tema escuro">${I.lua}</button>
          ${conta}
          <button type="button" class="nav-btn btn-menu" id="sd-btn-menu" aria-expanded="false" aria-controls="sd-menu" aria-label="Abrir menu">${I.menu}</button>
        </div>
      </nav>`;
    return true;
  }

  /* ---------- 2. TEMA (claro é o padrão; a escolha fica salva até clicar de novo) ----------
     config.js já aplicou o tema salvo no <html>; aqui só ajusta o botão e salva a troca. */
  function iniciarTema() {
    const btn = document.getElementById("sd-btn-tema");
    if (!btn) return;
    const doMenu = document.querySelector("[data-tema-botao]");   // v0.9.6: o mesmo botão dentro do menu (celular)
    const html = document.documentElement;
    const mostrar = (escuro) => {
      html.setAttribute("data-tema", escuro ? "escuro" : "claro");
      btn.innerHTML = escuro ? I.sol : I.lua;
      btn.setAttribute("aria-pressed", String(escuro));
      btn.setAttribute("aria-label", escuro ? "Ativar tema claro" : "Ativar tema escuro");
      if (doMenu) {
        doMenu.innerHTML = `${escuro ? I.sol : I.lua}<span>${escuro ? "Tema claro" : "Tema escuro"}</span>`;
        doMenu.setAttribute("aria-pressed", String(escuro));
      }
    };
    mostrar(html.getAttribute("data-tema") === "escuro");
    const trocar = () => {
      const escuro = html.getAttribute("data-tema") !== "escuro";
      mostrar(escuro);
      SD.tema.salvar(escuro ? "escuro" : "claro");
      // Avisa as páginas (ex.: mapa) que o tema mudou
      document.dispatchEvent(new CustomEvent("sd:tema", { detail: { escuro } }));
    };
    btn.addEventListener("click", trocar);
    if (doMenu) doMenu.addEventListener("click", trocar);
  }

  /* ---------- 3. MENU COMPACTO (3 riscos) ---------- */
  function iniciarMenu() {
    const btn = document.getElementById("sd-btn-menu");
    const menu = document.getElementById("sd-menu");
    const barra = document.getElementById("sd-navbar");
    if (!btn || !menu || !barra) return;

    const definir = (aberto) => {
      menu.classList.toggle("aberto", aberto);
      btn.setAttribute("aria-expanded", String(aberto));
      btn.setAttribute("aria-label", aberto ? "Fechar menu" : "Abrir menu");
      btn.innerHTML = aberto ? I.fechar : I.menu;
    };
    const aberto = () => menu.classList.contains("aberto");

    btn.addEventListener("click", () => definir(!aberto()));
    // Esc fecha e devolve o foco ao botão
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && aberto()) { definir(false); btn.focus(); }
    });
    // Toque/clique fora da barra fecha. "pointerdown" e não "click": no iPhone (Safari)
    // tocar numa área sem botão não gera "click" no documento (v0.8.1).
    document.addEventListener("pointerdown", (e) => {
      if (aberto() && !e.composedPath().includes(barra)) definir(false);
    });
    // Clicar num item (ex.: "Serviços" com #) fecha o menu
    menu.addEventListener("click", (e) => { if (e.target.closest("a")) definir(false); });
    // Ao aumentar a tela, o menu volta ao normal
    window.addEventListener("resize", () => { if (aberto() && getComputedStyle(btn).display === "none") definir(false); });
  }

  /* ---------- 4. INÍCIO ---------- */
  function iniciar() {
    if (!montar()) return;
    // Sino tocado antes de carregar: guarda o toque (avisos.js abre o painel quando chegar)
    const sino = document.getElementById("sd-btn-avisos");
    if (sino) sino.addEventListener("click", () => { document.getElementById("sd-sino-lugar").dataset.tocado = "1"; }, { once: true });
    iniciarTema();
    iniciarMenu();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
