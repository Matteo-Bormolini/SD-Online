/* =====================================================================
   S.D — CONVITE DE FUNCIONÁRIO (convite/convite.js) · v0.9.7
   Abre com ?c=código. Passos: ver o convite → criar o acesso (e-mail do convite + senha)
   → confirmar o e-mail → "Entrar na equipe". Dados: firebase/equipe.js (window.SDEquipe).
   O banco confere tudo: e-mail igual ao do convite, e-mail confirmado, prazo de 7 dias (regras 26 e 27).
   v0.9.8: senha pela regra única do site (componentes/senha: mínimo 8) · "Esqueci a senha" no Entrar
           (link no e-mail do convite; depois de trocar, o login oferece "Voltar ao convite").
   ===================================================================== */
(function () {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const U = () => window.SDUtil;
  const CHAVE_NOME = "sd-convite-nome";
  const PARTES = ["#cv-criar", "#cv-entrar", "#cv-confirmar", "#cv-aceitar", "#cv-outra-conta"];
  let E = null, convite = null;

  const esperar = (nome, evento, ms = 12000) => (window[nome] ? Promise.resolve(window[nome]) : new Promise((ok) => {
    const t = setTimeout(() => ok(window[nome] || null), ms);
    document.addEventListener(evento, () => { clearTimeout(t); ok(window[nome]); }, { once: true });
  }));
  function texto(e) {
    const m = E.mensagemErro(e), generica = E.mensagemErro({ code: "__x" });
    return m === generica && e && e.message && !/^[A-Za-z_/-]+$/.test(e.message) ? e.message : m;
  }
  const estado = (t, tipo = "info") => { const p = $("#cv-estado"); p.hidden = !t; p.className = "mensagem " + tipo; p.textContent = t || ""; };
  const msg = (tipo, t) => U().mostrarMensagem($("#cv-msg"), tipo, t);
  const mostrar = (sel) => PARTES.forEach((p) => { $(p).hidden = p !== sel; });
  const guardarNome = (n) => { try { localStorage.setItem(CHAVE_NOME, n); } catch (_) { /* sem armazenamento */ } };
  const nomeGuardado = () => { try { return localStorage.getItem(CHAVE_NOME) || ""; } catch (_) { return ""; } };
  // v0.9.8: mesma regra de senha do site todo (antes: 8 + letras e números só aqui)
  const avaliarSenha = (s, nome) => (window.SDSenha
    ? window.SDSenha.avaliar(s, { nome, email: convite ? convite.email : "" })
    : { ok: s.length >= 8, erros: ["Use pelo menos 8 caracteres."] });
  const ESPERA_ESQUECI = 60000;                                               // 1 min entre pedidos do link

  /* ---------- 1. MOSTRA O CONVITE E O PASSO CERTO ---------- */
  async function passo() {
    const s = await E.situacao();
    U().limparMensagem($("#cv-msg"));
    if (!s.logado) { $("#cv-nome").value = nomeGuardado(); mostrar("#cv-criar"); return; }
    if (s.temPerfil) {
      $("#cv-outra-texto").textContent = s.email === convite.email
        ? E.mensagemErro({ code: "JA_TEM_CONTA" })
        : `Você está conectado como ${s.email}. ` + E.mensagemErro({ code: "CONVITE_OUTRO_EMAIL" });
      mostrar("#cv-outra-conta"); return;
    }
    if (s.email !== convite.email) {
      $("#cv-outra-texto").textContent = `Você está conectado como ${s.email}. ` + E.mensagemErro({ code: "CONVITE_OUTRO_EMAIL" });
      mostrar("#cv-outra-conta"); return;
    }
    if (!s.verificado) { $("#cv-email-confirmar").textContent = convite.email; mostrar("#cv-confirmar"); return; }
    $("#cv-nome-final").value = nomeGuardado();
    mostrar("#cv-aceitar");
  }

  /* ---------- 2. AÇÕES ---------- */
  function ligar() {
    $("#cv-criar").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const nome = $("#cv-nome").value.trim(), senha = $("#cv-senha").value;
      if ($("#cv-isca").value) return;                                        // robô: não faz nada
      if (nome.length < 2) { msg("erro", "Digite seu nome."); $("#cv-nome").focus(); return; }
      const r = avaliarSenha(senha, nome);
      if (!r.ok) { msg("erro", r.erros[0]); $("#cv-senha").focus(); return; }
      if (senha !== $("#cv-senha2").value) { msg("erro", "As senhas não são iguais."); $("#cv-senha2").focus(); return; }
      if (!$("#cv-aceite").checked) { msg("erro", E.mensagemErro({ code: "ACEITE_OBRIGATORIO" })); $("#cv-aceite").focus(); return; }
      const parar = U().carregando($("#cv-criar-btn"), "Criando…");
      try { guardarNome(nome); await E.criarAcesso(convite, { senha }); await passo(); }
      catch (e) { msg("erro", texto(e)); }
      finally { parar(); }
    });
    $("#cv-ja-tenho").addEventListener("click", () => { mostrar("#cv-entrar"); $("#cv-senha-entrar").focus(); });
    $("#cv-voltar-criar").addEventListener("click", () => { mostrar("#cv-criar"); $("#cv-nome").focus(); });
    // v0.9.8 · Esqueci a senha: manda o link de senha nova para o e-mail do convite (o mesmo pop-up do login)
    $("#cv-esqueci").addEventListener("click", async () => {
      const b = $("#cv-esqueci");
      if (!window.SDFirebase || !window.SDFirebase.solicitarLinkSenha) { msg("erro", "Não foi possível enviar agora. Recarregue a página e tente de novo."); return; }
      b.disabled = true;
      try {
        E.lembrarConvite(convite.codigo);                                          // depois de trocar, o login oferece voltar aqui
        await window.SDFirebase.solicitarLinkSenha(convite.email);
        msg("sucesso", `Se este e-mail já tem acesso, enviamos para ${convite.email} um link para criar uma senha nova (confira também o spam). Depois de trocar, volte a este convite.`);
      } catch (e) {
        msg("erro", e && e.code === "auth/too-many-requests" ? "Muitos pedidos seguidos. Aguarde alguns minutos e tente de novo." : texto(e));
      }
      setTimeout(() => { b.disabled = false; }, ESPERA_ESQUECI);                  // evita pedidos em série
    });
    $("#cv-entrar").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const parar = U().carregando($("#cv-entrar-btn"), "Entrando…");
      try { await E.entrar(convite, $("#cv-senha-entrar").value); await passo(); }
      catch (e) { msg("erro", texto(e)); }
      finally { parar(); }
    });
    $("#cv-ja-confirmei").addEventListener("click", async () => {
      const parar = U().carregando($("#cv-ja-confirmei"), "Conferindo…");
      try {
        await passo();
        if (!$("#cv-confirmar").hidden) msg("atencao", "Ainda não aparece como confirmado. Abra o link do e-mail e tente de novo.");
      } finally { parar(); }
    });
    $("#cv-reenviar").addEventListener("click", async () => {
      const parar = U().carregando($("#cv-reenviar"), "Enviando…");
      try { await E.reenviarConfirmacao(); msg("sucesso", "E-mail reenviado. Confira também o spam."); }
      catch (e) { msg("erro", texto(e)); }
      finally { parar(); }
    });
    $("#cv-aceitar").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const nome = $("#cv-nome-final").value.trim();
      if (nome.length < 2) { msg("erro", "Digite seu nome."); $("#cv-nome-final").focus(); return; }
      if (!$("#cv-aceite-final").checked) { msg("erro", E.mensagemErro({ code: "ACEITE_OBRIGATORIO" })); $("#cv-aceite-final").focus(); return; }
      const parar = U().carregando($("#cv-aceitar-btn"), "Entrando na equipe…");
      try {
        await E.aceitar(convite, nome);
        try { localStorage.removeItem(CHAVE_NOME); } catch (_) { /* sem armazenamento */ }
        if (window.SDFirebase && window.SDFirebase.gravarSessaoTela) await window.SDFirebase.gravarSessaoTela();
        msg("sucesso", "Pronto! Você entrou na equipe. Abrindo seu acesso…");
        setTimeout(() => location.assign(window.SD.urlPagina("perfilEquipe")), 900);
      } catch (e) { msg("erro", texto(e)); parar(); }
    });
    $("#cv-sair").addEventListener("click", async () => {
      await E.sair();
      E.esquecerConvite();
      location.reload();
    });
  }

  /* ---------- 3. INÍCIO ---------- */
  document.addEventListener("DOMContentLoaded", async () => {
    const codigo = new URLSearchParams(location.search).get("c") || "";
    E = await esperar("SDEquipe", "sd:equipe-pronto");
    if (!E) { estado("Não foi possível abrir o convite agora. Confira a internet e recarregue a página.", "erro"); return; }
    try { convite = await E.lerConvite(codigo); }
    catch (e) { E.esquecerConvite(); estado(texto(e), "erro"); return; }
    $("#cv-empresa").textContent = convite.empresaNome;
    $("#cv-email").textContent = $("#cv-email-campo").value = convite.email;
    const lista = $("#cv-permissoes");
    Object.entries(convite.permissoes || {}).filter(([, v]) => v).forEach(([k]) => {
      const p = E.PERMISSOES_EQUIPE[k];
      if (!p || !p[convite.empresaTipo]) return;
      const li = document.createElement("li");
      li.textContent = `${p.nome}: ${p[convite.empresaTipo]}`;
      lista.append(li);
    });
    $("#cv-validade").textContent = convite.apagarEm ? new Date(convite.apagarEm.toMillis()).toLocaleDateString("pt-BR") : "";
    $("#cv-convite").hidden = false;
    estado("");
    ligar();
    await passo();
  });
})();
