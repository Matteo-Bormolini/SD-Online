/* =====================================================================
   S.D — REGRAS DE ACESSO DA TELA (seguranca/acesso.js)
   Diz QUEM pode ver CADA parte do site. Carregar em TODAS as páginas,
   ANTES de configuracoes/config.js.
   Manter IGUAL a seguranca/permissoes.json (versão que o servidor usa).

   IMPORTANTE: isto só ESCONDE itens na tela. O bloqueio real tem de ser
   feito no SERVIDOR, conferindo o perfil em cada página e em cada consulta.
   ===================================================================== */
(function () {
  "use strict";

  /* ---------- 1. PERFIS (tipos de usuário) ----------
     v0.9.7 · Hierarquia: Cliente (cliente-cpf) · Empresa (cliente-cnpj) · Prestador · Administrador (adm)
     · Administrador Master (adm cujo UID está nas regras do banco). As PERMISSÕES de cada adm
     (contas, excluir, moderar, comandos, divulgacoes, indicadores, registro) ficam em usuarios/{uid}.permissoes,
     só o Master muda, e quem confere é o banco (firebase/firestore.rules). Lista: seguranca/permissoes.json → hierarquia. */
  const PERFIS = {
    "visitante":    "Visitante",
    "cliente-cpf":  "Cliente CPF",
    "cliente-cnpj": "Cliente CNPJ",
    "prestador":    "Prestador",
    "adm":          "Administrador"
  };
  const LOGADOS = ["cliente-cpf", "cliente-cnpj", "prestador", "adm"];

  /* ---------- 2. RECURSO → PERFIS QUE PODEM ACESSAR ("*" = todos) ----------
     Os nomes dos itens do menu são os mesmos "id" de configuracoes/config.js. */
  const REGRAS = {
    // Itens do menu e páginas públicas
    "inicio":    ["*"],
    "servicos":  ["*"],       // seção "Serviços" da Home do visitante (só nomes)
    "politicas": ["*"],
    "suporte":   ["*"],
    // "Serviços" (buscar prestadores e pedir orçamento) — só clientes (e adm para suporte).
    // O prestador NUNCA vê: não pode conhecer dados dos concorrentes.
    "clientes":  ["cliente-cpf", "cliente-cnpj", "adm"],
    // "Seus Serviços" (quadro de contatos, orçamentos e serviços) — só prestador (e adm)
    "prestador": ["prestador", "adm"],
    // Conta
    "login-cadastro": ["visitante"],
    "meu-perfil":     LOGADOS,
    "sair":           LOGADOS,
    // Páginas de perfil (o adm acessa todas para manutenção e suporte)
    "perfil-adm":          ["adm"],
    "perfil-cliente-cpf":  ["cliente-cpf", "adm"],
    "perfil-cliente-cnpj": ["cliente-cnpj", "adm"],
    "perfil-prestador":    ["prestador", "adm"],
    // Perfil do prestador visto pelo CLIENTE (só dados públicos, ?visao=cliente)
    "perfil-prestador-publico": ["cliente-cpf", "cliente-cnpj", "adm"],
    // Avaliações (v0.8.5: páginas solicitacao/ e interruptores/ apagadas)
    "avaliacoes":  LOGADOS
  };

  /* ---------- 3. FUNÇÕES ---------- */
  // Negar por padrão: recurso sem regra fica bloqueado
  function pode(perfil, recurso) {
    const regra = REGRAS[recurso];
    if (!regra) return false;
    return regra.includes("*") || regra.includes(perfil || "visitante");
  }
  // Nome amigável do perfil ("cliente-cpf" → "Cliente CPF")
  const nomePerfil = (perfil) => PERFIS[perfil] || PERFIS.visitante;
  const perfilValido = (perfil) => Object.prototype.hasOwnProperty.call(PERFIS, perfil);

  window.SD_ACESSO = Object.freeze({ PERFIS, LOGADOS, REGRAS, pode, nomePerfil, perfilValido });
})();
