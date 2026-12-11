/* =====================================================================
   S.D — PERFIL DO FUNCIONÁRIO (perfil-equipe/perfil-equipe.js) · v0.9.7
   Funcionário de prestador (equipe-prestador) ou de empresa cliente (equipe-cnpj):
   vê a empresa e o que pode fazer, atalhos, "Em orçamento" (empresa cliente), seus dados,
   privacidade (baixar dados, sair dos outros aparelhos, avisos no celular) e sair da equipe.
   Quem confere as permissões é o BANCO (regras 01c). Aqui só mostra.
   ===================================================================== */
(function () {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const U = () => window.SDUtil;
  const esperar = (nome, evento, ms = 12000) => (window[nome] ? Promise.resolve(window[nome]) : new Promise((ok) => {
    const t = setTimeout(() => ok(window[nome] || null), ms);
    document.addEventListener(evento, () => { clearTimeout(t); ok(window[nome]); }, { once: true });
  }));
  const PERMISSOES = {
    contatos: { nome: "Contatos e orçamentos", prestador: "Ver, responder e orçar os contatos dos clientes", "cliente-cnpj": "Pedir contato a prestadores e acompanhar os orçamentos" },
    avaliacoes: { nome: "Responder avaliações", prestador: "Ver e responder as avaliações da empresa" }
  };
  function atalho(texto, pagina) {
    const a = document.createElement("a");
    a.className = "btn btn-principal btn-pequeno";
    a.href = window.SD.urlPagina(pagina);
    a.textContent = texto;
    return a;
  }

  async function empresa(F) {
    const a = await F.ator(true);
    const situacao = $("#pe-situacao"), lista = $("#pe-permissoes"), atalhos = $("#pe-atalhos");
    $("#pe-conteudo").hidden = false;
    if (!a || a.removido) {
      $("#pe-empresa").textContent = "(sem empresa)";
      situacao.textContent = "Sem acesso"; situacao.className = "eq-chip eq-chip-atencao";
      $("#pe-estado").className = "mensagem atencao";
      $("#pe-estado").textContent = F.mensagemErro({ code: "EQUIPE_REMOVIDA" }) + " Se foi engano, peça um novo convite. Você pode excluir este acesso no fim da página.";
      return a;
    }
    $("#pe-estado").hidden = true;
    $("#pe-empresa").textContent = a.nome || "Empresa";
    situacao.textContent = a.ativo ? "Ativo" : "Pausado";
    situacao.className = "eq-chip " + (a.ativo ? "eq-chip-ok" : "eq-chip-atencao");
    const ligadas = Object.entries(a.permissoes || {}).filter(([k, v]) => v && PERMISSOES[k] && PERMISSOES[k][a.tipo]);
    lista.replaceChildren();
    ligadas.forEach(([k]) => { const li = document.createElement("li"); li.textContent = `${PERMISSOES[k].nome}: ${PERMISSOES[k][a.tipo]}`; lista.append(li); });
    if (!ligadas.length) { const li = document.createElement("li"); li.textContent = "Nenhuma permissão ligada no momento."; lista.append(li); }
    if (!a.ativo) {
      $("#pe-estado").hidden = false; $("#pe-estado").className = "mensagem atencao";
      $("#pe-estado").textContent = "Seu acesso está pausado pelo responsável pela empresa. Enquanto estiver pausado, você não vê os dados da empresa.";
      return a;
    }
    atalhos.replaceChildren();
    if (F.podeComo(a, "contatos") && a.tipo === "prestador") atalhos.append(atalho("Abrir Seus Serviços", "seusServicos"));
    if (F.podeComo(a, "contatos") && a.tipo === "cliente-cnpj") atalhos.append(atalho("Buscar prestadores", "localizarPrestador"));
    if (F.podeComo(a, "avaliacoes") && a.tipo === "prestador") atalhos.append(atalho("Ver avaliações", "avaliacoes"));
    // Empresa cliente: "Em orçamento" (confirmar serviço e avaliar continuam com o dono da conta)
    if (F.podeComo(a, "contatos") && a.tipo === "cliente-cnpj") {
      const T = await esperar("SDPedidos", "sd:pedidos-pronto");
      const D = window.SDPedidosDados;
      if (T && D) {
        try {
          await D.carregar(true);
          const alvo = $("#pe-em-orcamento");
          const caixa = document.createElement("div");
          alvo.replaceChildren(caixa);
          T.renderizarEmOrcamento(caixa, {});             // o bloco traz o próprio título "Em orçamento e em andamento"
          if (!caixa.children.length) { caixa.hidden = false; caixa.className = "nota"; caixa.textContent = "Em orçamento: nenhum pedido agora."; }
        } catch (e) { $("#pe-em-orcamento").textContent = "Não foi possível carregar os pedidos: " + D.mensagemErro(e); }
      }
    }
    return a;
  }

  function dados(F, eu) {
    $("#pe-nome").value = eu.nome || "";
    $("#pe-email").value = eu.email || "";
    const principal = (eu.telefones || []).find((t) => t.principal) || (eu.telefones || [])[0];
    $("#pe-whats").value = principal ? U().formatarTelefone(principal.numero) : "";
    $("#pe-form").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const nome = $("#pe-nome").value.trim(), numero = U().soDigitos($("#pe-whats").value);
      if (nome.length < 2) { U().mostrarMensagem($("#pe-msg"), "erro", "Digite seu nome."); return; }
      if (numero && !U().telefoneValido(numero)) { U().mostrarMensagem($("#pe-msg"), "erro", "WhatsApp inválido. Use DDD + número."); return; }
      const parar = U().carregando($("#pe-salvar"), "Salvando…");
      try {
        await F.atualizarCampos({ nome, telefones: numero ? [{ numero, principal: true }] : [] });
        U().mostrarMensagem($("#pe-msg"), "sucesso", "Dados salvos.");
      } catch (e) { U().mostrarMensagem($("#pe-msg"), "erro", F.mensagemErro(e)); }
      finally { parar(); }
    });
  }

  function privacidade(F) {
    const msg = $("#pe-priv-msg");
    $("#pe-baixar").addEventListener("click", async () => {
      const parar = U().carregando($("#pe-baixar"), "Preparando…");
      try {
        const M = await import(new URL(window.SD.caminho("firebase/meus-dados.js"), location.href).href);
        await M.baixar();
        U().mostrarMensagem(msg, "sucesso", "Pronto: o arquivo foi baixado (pasta Downloads). Guarde em lugar seguro.");
      } catch (e) { U().mostrarMensagem(msg, "erro", "Não foi possível agora. " + F.mensagemErro(e)); }
      finally { parar(); }
    });
    $("#pe-sair-outros").addEventListener("click", async () => {
      const ok = await window.SDConfirmar({ tipo: "editar", titulo: "Sair dos outros aparelhos?", sim: "Sim, sair dos outros",
        texto: "Este aparelho continua conectado. Os outros saem na próxima ação e precisam da senha para entrar." });
      if (!ok) return;
      const parar = U().carregando($("#pe-sair-outros"), "Encerrando…");
      try { await F.sairDosOutrosAparelhos(); U().mostrarMensagem(msg, "sucesso", "Feito: os outros aparelhos foram desconectados."); }
      catch (e) { U().mostrarMensagem(msg, "erro", "Não foi possível agora. " + F.mensagemErro(e)); }
      finally { parar(); }
    });
    $("#pe-excluir").addEventListener("click", async () => {
      const ok = await window.SDConfirmar({ tipo: "excluir", titulo: "Sair da equipe e excluir seu acesso?", sim: "Sim, excluir meu acesso",
        texto: "Seu login, seus dados e seus aparelhos com avisos são apagados. Não dá para desfazer: para voltar, precisa de um novo convite." });
      if (!ok) return;
      const parar = U().carregando($("#pe-excluir"), "Excluindo…");
      try { await F.excluirConta(); location.assign(window.SD.urlPagina("inicio")); }
      catch (e) {
        const t = e && e.code === "auth/requires-recent-login"
          ? "Por segurança, saia e entre de novo (com a senha) e depois exclua em até 5 minutos." : F.mensagemErro(e);
        U().mostrarMensagem($("#pe-excluir-msg"), "erro", t);
        parar();
      }
    });
  }

  document.addEventListener("DOMContentLoaded", async () => {
    const tipo = window.SD.tipoUsuario();
    if (tipo === "adm") { $("#pe-estado").textContent = "Esta página é do funcionário. O adm vê as equipes na aba Usuários (pelo console)."; return; }
    const F = await esperar("SDFirebase", "sd:firebase-pronto");
    if (!F) { $("#pe-estado").textContent = "Não foi possível carregar agora. Recarregue a página."; return; }
    await F.pronto;
    const eu = await F.meusDados().catch(() => null);
    if (!eu || !(F.TIPOS_EQUIPE || []).includes(eu.tipo)) { $("#pe-estado").textContent = "Esta página é só para contas de funcionário."; return; }
    dados(F, eu);
    privacidade(F);
    try { await empresa(F); }
    catch (e) { $("#pe-estado").className = "mensagem erro"; $("#pe-estado").textContent = "Não foi possível carregar a empresa: " + F.mensagemErro(e); }
  });
})();
