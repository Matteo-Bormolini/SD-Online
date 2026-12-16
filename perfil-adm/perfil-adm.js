/* =====================================================================
   S.D — PERFIL DO ADMINISTRADOR (perfil-adm/perfil-adm.js)
   O comportamento comum (abas, telefones, edição, exclusão) vem de
   componentes/perfil-base/perfil-base.js. Aqui fica só o exclusivo do adm:
     - "Cargo" = "Administrador - <cargo definido pelo líder>"
     - Foto de perfil (sem foto → iniciais do nome)
     - Aba "Administração" (v0.8.5: botões de comando do site, por grupo), aba "Usuários" (v0.9.4: usuarios-adm.js)
       e aba "Divulgações" (divulgacoes-adm.js)
   O adm vê dados sigilosos dos usuários, mas NUNCA a senha (hash no servidor).
   DADOS: sempre os REAIS (Firebase). Sem dados fictícios desde a v0.7.9.
   ===================================================================== */
(function () {
  "use strict";
  const U = window.SDUtil, P = window.SDPerfil, SD = window.SD;
  const $ = P.$;

  /* ---------- 1. CONFIGURAÇÃO (fácil de ajustar) ---------- */
  const CONFIG = {
    ...P.PADRAO                  // telefones (4), fotos (JPG/PNG/WEBP até 5 MB)
  };

  /* ---------- 2. DADOS DO PERFIL ----------
     Começa VAZIO; carregarDadosReais() preenche com a conta logada. */
  const perfil = {
    nome: "", cargoBase: "Administrador", cargoLider: "", email: "",
    telefones: [{ numero: "", principal: true }],
    endereco: "", numero: "", complemento: "", bairro: "", cep: "", cidade: "", uf: "",
    foto: null
  };

  let telefones = null;

  /* ---------- 3. EXIBIÇÃO DOS DADOS ---------- */
  function renderizarDados() {
    P.preencherCampos({
      nome: perfil.nome,
      // v0.9.8: a conta Master mostra "Administrador Master" também no Cargo (antes só na aba Segurança)
      cargo: perfil.master === true ? "Administrador Master"
        : perfil.cargoLider ? perfil.cargoBase + " - " + perfil.cargoLider : perfil.cargoBase,  // espaço antes e depois do "-"
      email: perfil.email,
      ...P.enderecoParaTela(perfil)
    });
    P.preencherPlaceholders({
      "f-nome": perfil.nome, "f-email": perfil.email,
      "f-telefone": U.formatarTelefone(perfil.telefones.find((t) => t.principal)?.numero),
      ...P.placeholdersEndereco(perfil),
      "f-senha": "Deixe vazio para manter a atual", "f-senha2": "Repita a nova senha"
    });
    if (telefones) telefones.renderizar();
    renderizarFoto();
  }

  /* ---------- 4. FOTO DE PERFIL ---------- */
  function renderizarFoto() {
    const img = $("#foto-perfil");
    img.src = perfil.foto || U.iconeIniciais(perfil.nome);
    img.alt = "Foto de perfil de " + perfil.nome;
  }

  function iniciarFotos() {
    const msg = $("#msg-foto");
    $("#btn-foto").addEventListener("click", () => $("#input-foto").click());

    $("#input-foto").addEventListener("change", async (e) => {
      const arq = e.target.files[0];
      e.target.value = "";
      if (!arq) return;
      const erro = P.validarArquivo(arq, CONFIG);
      if (erro) { U.mostrarMensagem(msg, "erro", erro); return; }
      await P.salvarFoto(perfil, arq, msg, renderizarFoto);   // reduz (256 px) e salva no perfil
    });
  }

  /* ---------- 5. ABA ADMINISTRAÇÃO: BOTÕES DE COMANDO (v0.8.5) ----------
     Comandos do SITE TODO (configuracoes/interruptores.js → comando: true).
     Ligado = faz a regra · Desligado = pula a etapa. Cada um salva na hora,
     confirma "Salvo" e, se o banco recusar, o botão VOLTA sozinho.
     Separados por quem é afetado: Todos · Clientes · Prestadores.
     Os botões individuais (Localização, Mostrar contatos, Tema…) ficam só no perfil de cada pessoa. */
  const GRUPOS = { todos: "Todos", clientes: "Clientes", prestadores: "Prestadores" };   // ← MUDE AQUI

  async function iniciarComandos() {
    const caixa = $("#adm-comandos"), msg = $("#msg-config-site");
    const F = window.SDFirebase, R = window.SD_INTERRUPTORES;
    if (!caixa || !R) return;
    if (!F || !F.ativo) { caixa.textContent = "Disponível só com o Firebase ligado."; return; }
    let cfg;
    try { cfg = await F.configSite(true); }
    catch (_) { caixa.textContent = "Não foi possível ler os comandos agora."; return; }
    const comandos = Object.entries(R.LISTA).filter(([, b]) => b.comando && b.campo);
    caixa.innerHTML = "";
    Object.entries(GRUPOS).forEach(([g, titulo]) => {
      const sec = document.createElement("section");
      sec.className = "adm-grupo";
      const h4 = document.createElement("h4");
      h4.textContent = titulo;
      sec.append(h4);
      const doGrupo = comandos.filter(([, b]) => (b.grupo || "todos") === g);
      if (!doGrupo.length) {
        const p = document.createElement("p"); p.className = "adm-grupo-vazio"; p.textContent = "Nenhum comando ainda.";
        sec.append(p);
      } else {
        const ul = document.createElement("ul");
        ul.className = "adm-grupo-lista";
        doGrupo.forEach(([id, b]) => {
          R.gravar(id, typeof cfg[b.campo] === "boolean" ? cfg[b.campo] : !!b.padrao);   // estado REAL do banco (sem valor: o padrão)
          const li = document.createElement("li");
          li.className = "adm-comando";
          const botao = document.createElement("button");
          botao.className = "interruptor";
          botao.dataset.interruptor = id;
          const desc = document.createElement("p");
          desc.className = "adm-comando-desc";
          desc.textContent = b.oQueFaz.replace(/\s*Vale para o SITE TODO\.?/, "");
          li.append(botao, desc);
          ul.append(li);
        });
        sec.append(ul);
      }
      caixa.append(sec);
    });
    window.SD_INTERRUPTORES_LIGAR(caixa);

    // Mostra o estado do botão sem disparar o salvamento de novo
    const pintar = (botao, ligado) => {
      botao.setAttribute("aria-checked", String(ligado));
      botao.querySelector(".interruptor-estado").textContent = ligado ? "Ligado" : "Desligado";
      const aviso = botao.nextElementSibling;
      if (aviso && aviso.classList.contains("interruptor-aviso")) aviso.hidden = ligado;
    };
    const botaoDe = (id) => caixa.querySelector(`[data-interruptor="${id}"]`);
    document.addEventListener("sd:interruptor", (ev) => {        // clique: trava enquanto salva
      const b = botaoDe(ev.detail.id);
      if (!b) return;
      b.disabled = true;
      U.mostrarMensagem(msg, "info", "Salvando…");
    });
    document.addEventListener("sd:interruptor-salvo", (ev) => {
      const b = botaoDe(ev.detail.id);
      if (!b) return;
      b.disabled = false;
      U.mostrarMensagem(msg, "sucesso", `Salvo: "${R.LISTA[ev.detail.id].nome}" ${ev.detail.ligado ? "ligado" : "desligado"}.`);
    });
    document.addEventListener("sd:interruptor-erro", (ev) => {
      const b = botaoDe(ev.detail.id);
      if (!b) return;
      const voltar = b.getAttribute("aria-checked") !== "true";   // estado de antes do clique
      pintar(b, voltar);
      R.gravar(ev.detail.id, voltar);
      b.disabled = false;
      U.mostrarMensagem(msg, "erro", "Não foi possível salvar (o botão voltou como estava): " + ev.detail.erro);
    });
    P.atualizarAltura();
  }

  /* ---------- 6. INÍCIO ---------- */
  document.addEventListener("DOMContentLoaded", async () => {
    // Conta real (Firebase): dados do adm logado
    await P.carregarDadosReais(perfil, "adm");
    telefones = P.iniciarTelefones(perfil, { max: CONFIG.maxTelefonesSecundarios });
    renderizarDados();
    P.iniciarSanfona();
    P.iniciarFormulario({
      perfil,
      coletar: (valor) => ({ nome: valor("f-nome") }),
      camposTexto: ["nome"],
      validar: (d, marcar) => {
        if (d.nome && d.nome.split(/\s+/).length < 2) marcar("f-nome", "Informe nome e sobrenome.");
      },
      aoConcluir: renderizarDados
    });
    iniciarFotos();
    P.iniciarExclusao();
    // v0.9.7: só as abas que esta conta pode usar (o banco confere de novo). Sem resposta do módulo: mostra todas.
    const abas = await abasPermitidas();
    P.iniciarAbas({ abas });   // v0.9.6: Indicadores · v0.9.7: Segurança (mesma ordem dos painéis)
    if (abas.includes("#aba-admin")) iniciarComandos();
  });

  /* ---------- 7. ABAS POR PERMISSÃO (v0.9.7) ----------
     Aba → permissão (firebase/registro-adm.js). Perfil e Segurança: sempre. ← MUDE AQUI ao criar aba nova */
  const ABA_PERMISSAO = {
    "#aba-indicadores": ["indicadores"], "#aba-admin": ["comandos"], "#aba-usuarios": ["contas", "excluir", "moderar", "indicadores"],
    "#aba-divulgacoes": ["divulgacoes"]
  };
  const TODAS_AS_ABAS = ["#aba-perfil", "#aba-indicadores", "#aba-admin", "#aba-usuarios", "#aba-divulgacoes", "#aba-seguranca"];
  function esperarRegistro(ms) {
    return new Promise((ok) => {
      if (window.SDRegistroAdm) return ok(window.SDRegistroAdm);
      const t = setTimeout(() => ok(null), ms);
      document.addEventListener("sd:registro-adm-pronto", () => { clearTimeout(t); ok(window.SDRegistroAdm); }, { once: true });
    });
  }
  async function abasPermitidas() {
    const R = await esperarRegistro(8000);
    if (!R) return TODAS_AS_ABAS;
    try { await R.papel(); } catch (_) { return TODAS_AS_ABAS; }
    return TODAS_AS_ABAS.filter((aba) => {
      const precisa = ABA_PERMISSAO[aba];
      if (!precisa || precisa.some((p) => R.pode(p))) return true;
      const botao = $(aba), painel = botao && document.getElementById(botao.getAttribute("aria-controls"));
      if (botao) botao.remove();                       // sem permissão: aba e painel saem da página
      if (painel) painel.remove();
      return false;
    });
  }
})();
