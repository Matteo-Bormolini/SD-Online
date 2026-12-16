/* =====================================================================
   S.D — FUNCIONÁRIOS DA EMPRESA (componentes/equipe/equipe.js) · v0.9.7
   Bloco "Funcionários" no perfil do PRESTADOR e da EMPRESA CLIENTE (só o dono da conta vê).
   Convidar (e-mail + permissões) · copiar/enviar o link · mudar permissões · pausar · remover.
   Dados: firebase/equipe.js (window.SDEquipe). Quem confere é o banco (regras 01c, 26 e 27).
   Uso: incluir este arquivo e equipe.css na página; o bloco entra sozinho depois de
   "Privacidade e segurança da conta" (componentes/perfil-base).
   ===================================================================== */
(function () {
  "use strict";
  const U = window.SDUtil, SD = window.SD;
  const TIPOS_DONO = ["prestador", "cliente-cnpj"];

  /* ---------- 1. APOIO ---------- */
  function el(tag, atributos = {}, filhos = []) {
    const e = document.createElement(tag);
    Object.entries(atributos).forEach(([k, v]) => { if (v !== false && v != null) e.setAttribute(k, v === true ? "" : v); });
    [].concat(filhos).forEach((f) => { if (f != null) e.append(f); });
    return e;
  }
  const esperar = (nome, evento, ms = 10000) => (window[nome] ? Promise.resolve(window[nome]) : new Promise((ok) => {
    const t = setTimeout(() => ok(window[nome] || null), ms);
    document.addEventListener(evento, () => { clearTimeout(t); ok(window[nome]); }, { once: true });
  }));
  // Erro → texto (mensagens próprias do módulo aparecem como estão)
  function texto(E, e) {
    const m = E.mensagemErro(e), generica = E.mensagemErro({ code: "__x" });
    return m === generica && e && e.message && !/^[A-Za-z_/-]+$/.test(e.message) ? e.message : m;
  }
  const dataCurta = (t) => {
    const ms = t && typeof t.toMillis === "function" ? t.toMillis() : 0;
    return ms ? new Date(ms).toLocaleDateString("pt-BR") : "";
  };
  async function copiar(textoCopiar, botao) {
    try { await navigator.clipboard.writeText(textoCopiar); botao.textContent = "Copiado"; }
    catch (_) { window.prompt("Copie o link:", textoCopiar); }
    setTimeout(() => { botao.textContent = "Copiar link"; }, 2500);
  }
  const linkWhats = (link, empresa) => "https://wa.me/?text=" + encodeURIComponent(
    `Convite para entrar na equipe de ${empresa} na S.D Serviços Digitais. Abra o link e crie seu acesso com este e-mail (vale 7 dias): ${link}`);

  /* ---------- 2. BLOCO ---------- */
  function montar(E) {
    const msg = el("div", { class: "mensagem", role: "status", "aria-live": "polite" });
    const membros = el("ul", { class: "eq-lista", id: "eq-membros", "aria-label": "Funcionários" });
    const convites = el("ul", { class: "eq-lista", id: "eq-convites", "aria-label": "Convites abertos" });
    const tituloConvites = el("h4", {}, ["Convites abertos"]);
    const email = el("input", { type: "email", id: "eq-email", autocomplete: "off", maxlength: "254", required: true, "aria-describedby": "eq-email-dica" });
    const caixasPerm = el("div", { class: "eq-permissoes" });
    const gerar = el("button", { type: "submit", class: "btn btn-principal btn-pequeno" }, ["Gerar convite"]);
    const resultado = el("div", { class: "eq-resultado", hidden: true });
    const form = el("form", { class: "eq-form", novalidate: true }, [
      el("div", { class: "campo" }, [el("label", { for: "eq-email" }, ["E-mail do funcionário"]), email,
        // v0.9.8: e-mail que já tem conta na S.D é recusado no convite (1 e-mail = 1 conta)
        el("span", { class: "dica", id: "eq-email-dica" }, ["Use um e-mail sem conta na S.D (quem já tem conta é recusado). Ele vai criar o acesso com este mesmo e-mail."])]),
      el("fieldset", { class: "eq-fieldset" }, [el("legend", {}, ["O que ele pode fazer"]), caixasPerm]),
      el("div", { class: "eq-form-acoes" }, [gerar]), resultado
    ]);
    const convidar = el("details", { class: "eq-convidar" }, [el("summary", {}, ["Convidar funcionário"]), form]);
    const caixa = el("section", { class: "perfil-equipe", id: "perfil-equipe", "aria-labelledby": "perfil-equipe-titulo" }, [
      el("h3", { id: "perfil-equipe-titulo" }, ["Funcionários da empresa"]),
      el("p", { class: "nota" }, ["Cada funcionário entra com o próprio e-mail e senha e só faz o que você liberar. ",
        "Você pausa ou remove quando quiser. Perfil, dados do CNPJ, confirmar serviço, avaliar e excluir a conta continuam só com você. ",
        `Até ${E.LIMITES.maxEquipe} pessoas (funcionários + convites abertos).`]),
      membros, tituloConvites, convites, convidar, msg
    ]);
    return { caixa, msg, membros, convites, tituloConvites, email, caixasPerm, form, gerar, resultado };
  }

  // Caixas de permissão (prefixo = id único por linha)
  function caixasPermissao(E, tipo, marcadas, prefixo) {
    return E.permissoesDoTipo(tipo).map((k) => {
      const id = `${prefixo}-${k}`;
      const caixa = el("input", { type: "checkbox", id, "data-permissao": k, checked: !!(marcadas && marcadas[k]) });
      return el("label", { class: "eq-permissao", for: id }, [caixa,
        el("span", {}, [el("strong", {}, [E.PERMISSOES_EQUIPE[k].nome]), " — ", E.PERMISSOES_EQUIPE[k][tipo]])]);
    });
  }
  const lerPermissoes = (raiz) => {
    const p = {};
    raiz.querySelectorAll("input[data-permissao]").forEach((c) => { p[c.dataset.permissao] = c.checked; });
    return p;
  };

  /* ---------- 3. LISTAS ---------- */
  function desenhar(E, t, dados) {
    t.membros.replaceChildren();
    if (!dados.membros.length) t.membros.append(el("li", { class: "eq-vazio" }, ["Nenhum funcionário ainda."]));
    dados.membros.forEach((m, i) => {
      const linha = el("li", { class: "eq-item" + (m.ativo ? "" : " eq-pausado") });
      const situacao = el("span", { class: "eq-chip" + (m.ativo ? " eq-chip-ok" : "") }, [m.ativo ? "Ativo" : "Pausado"]);
      const perms = el("div", { class: "eq-permissoes" }, caixasPermissao(E, dados.tipo, m.permissoes, `eq-m${i}`));
      const salvar = el("button", { type: "button", class: "btn btn-pequeno" }, ["Salvar acesso"]);
      const pausar = el("button", { type: "button", class: "btn btn-pequeno" }, [m.ativo ? "Pausar" : "Reativar"]);
      const remover = el("button", { type: "button", class: "btn btn-pequeno btn-perigo" }, ["Remover"]);
      linha.append(
        el("div", { class: "eq-cabeca" }, [el("strong", {}, [m.nome || "Funcionário"]), situacao]),
        el("div", { class: "eq-email" }, [m.email || ""]),
        perms, el("div", { class: "eq-acoes" }, [salvar, pausar, remover]));
      salvar.addEventListener("click", () => acao(E, t, salvar, () => E.salvarMembro(m, { permissoes: lerPermissoes(perms), ativo: m.ativo }), "Acesso salvo."));
      pausar.addEventListener("click", () => acao(E, t, pausar, () => E.salvarMembro(m, { permissoes: m.permissoes, ativo: !m.ativo }),
        m.ativo ? "Acesso pausado: ele não vê mais nada da empresa até você reativar." : "Acesso reativado."));
      remover.addEventListener("click", async () => {
        const ok = await window.SDConfirmar({ tipo: "excluir", titulo: `Remover ${m.nome || "este funcionário"}?`, sim: "Sim, remover",
          texto: "Ele perde o acesso à empresa na hora. A conta dele continua existindo (ele pode excluir), mas sem ver nada da empresa." });
        if (ok) acao(E, t, remover, () => E.removerMembro(m), "Funcionário removido.");
      });
      t.membros.append(linha);
    });
    t.convites.replaceChildren();
    t.tituloConvites.hidden = t.convites.hidden = !dados.convites.length;
    dados.convites.forEach((c) => {
      const copiarBtn = el("button", { type: "button", class: "btn btn-pequeno" }, ["Copiar link"]);
      const zap = el("a", { class: "btn btn-pequeno", href: linkWhats(c.link, c.empresaNome), target: "_blank", rel: "noopener noreferrer" }, ["Enviar pelo WhatsApp"]);
      const cancelar = el("button", { type: "button", class: "btn btn-pequeno btn-perigo" }, ["Cancelar"]);
      copiarBtn.addEventListener("click", () => copiar(c.link, copiarBtn));
      cancelar.addEventListener("click", () => acao(E, t, cancelar, () => E.cancelarConvite(c.codigo), "Convite cancelado: o link não funciona mais."));
      t.convites.append(el("li", { class: "eq-item" }, [
        el("div", { class: "eq-cabeca" }, [el("strong", {}, [c.email]), el("span", { class: "eq-chip" }, [`Vale até ${dataCurta(c.apagarEm)}`])]),
        el("div", { class: "eq-acoes" }, [copiarBtn, zap, cancelar])]));
    });
  }
  async function recarregar(E, t) {
    try { desenhar(E, t, await E.minhaEquipe()); }
    catch (e) { U.mostrarMensagem(t.msg, "erro", "Não foi possível carregar a equipe: " + texto(E, e)); }
  }
  async function acao(E, t, botao, fazer, ok) {
    const parar = U.carregando(botao, "Salvando…");
    try { await fazer(); U.mostrarMensagem(t.msg, "sucesso", ok); await recarregar(E, t); }
    catch (e) { if (!e || e.code !== "CANCELADO") U.mostrarMensagem(t.msg, "erro", texto(E, e)); }
    finally { parar(); }
  }

  /* ---------- 4. INÍCIO ---------- */
  async function iniciar() {
    if (!SD || !TIPOS_DONO.includes(SD.tipoUsuario())) return;
    if (new URLSearchParams(location.search).get("visao")) return;     // perfil visto por outra pessoa
    let lugar = null;
    for (let i = 0; i < 40 && !(lugar = document.getElementById("perfil-privacidade")); i++) await new Promise((r) => setTimeout(r, 250));
    if (!lugar || document.getElementById("perfil-equipe")) return;
    const E = await esperar("SDEquipe", "sd:equipe-pronto");
    if (!E) return;
    const t = montar(E);
    (document.getElementById("perfil-push") || lugar).after(t.caixa);
    const tipo = SD.tipoUsuario();
    t.caixasPerm.append(...caixasPermissao(E, tipo, { contatos: true }, "eq-novo"));
    t.form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      U.limparMensagem && U.limparMensagem(t.msg);
      if (!U.emailValido(t.email.value.trim())) { U.mostrarMensagem(t.msg, "erro", "Digite um e-mail válido."); t.email.focus(); return; }
      const parar = U.carregando(t.gerar, "Gerando…");
      try {
        const r = await E.convidar(t.email.value, lerPermissoes(t.caixasPerm));
        const copiarBtn = el("button", { type: "button", class: "btn btn-pequeno" }, ["Copiar link"]);
        copiarBtn.addEventListener("click", () => copiar(r.link, copiarBtn));
        const empresa = (await E.minhaEquipe()).convites.find((c) => c.codigo === r.codigo);
        t.resultado.replaceChildren(
          el("p", {}, ["Convite criado. Envie o link SÓ para o funcionário (vale 7 dias e só funciona com o e-mail informado):"]),
          el("input", { type: "text", readonly: true, value: r.link, class: "eq-link", "aria-label": "Link do convite" }),
          el("div", { class: "eq-acoes" }, [copiarBtn,
            el("a", { class: "btn btn-pequeno", href: linkWhats(r.link, empresa ? empresa.empresaNome : "sua empresa"), target: "_blank", rel: "noopener noreferrer" }, ["Enviar pelo WhatsApp"])]));
        t.resultado.hidden = false;
        t.email.value = "";
        await recarregar(E, t);
      } catch (e) {
        if (!e || e.code !== "CANCELADO") U.mostrarMensagem(t.msg, "erro", texto(E, e));
      } finally { parar(); }
    });
    await recarregar(E, t);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
