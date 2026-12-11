/* =====================================================================
   S.D — CONEXÃO COM O FIREBASE (firebase/firebase.js)
   Único arquivo que fala com o Firebase (login + banco de dados).
   As telas usam só window.SDFirebase (lista no fim do arquivo).

   Como entra nas páginas: ÚLTIMO script do <head>, com type="module":
     <script type="module" src="../firebase/firebase.js"></script>
   (type="module" não funciona abrindo o arquivo direto do PC: use o
    GitHub Pages ou um servidor local, ex.: Live Server do VS Code.)

   O que ele faz:
     1. Entrar, sair, criar conta em 2 passos (dados → confirma o e-mail → perfil
        e reserva do CPF/CNPJ), apagar conta.
     2. "Esqueci a senha" com o pop-up do site (link do e-mail).
     3. Confirma o e-mail quando a pessoa clica no link de verificação.
     4. Lê e salva os dados do perfil (coleção "usuarios").
     5. Mantém a "sessão da tela" (configuracoes/config.js) igual ao Firebase.
     6. Ponto no mapa (endereço → latitude/longitude, OpenStreetMap Nominatim).
     7. VITRINE: cartão público do prestador (coleção "vitrine"), que os
        clientes leem na busca. Só dados públicos; nunca CPF/CNPJ, e-mail ou endereço completo.
     8. Carrega os módulos do Ciclo 3 (v0.8.0), que usam esta mesma conexão:
        firebase/fotos.js (fotos compactadas) e firebase/pedidos.js (contatos,
        orçamentos e avisos). Eles importam { db, auth, pronto } daqui.
     9. Home do prestador (v0.8.2): carrega firebase/divulgacoes.js SÓ na
        página inicial e no Perfil do adm (aba "Divulgações", v0.8.3).
    10. Aceite dos Termos (v0.9.3): grava versão + hora no cadastro e mostra o
        pop-up "Li e aceito" a quem ainda não aceitou a versão atual (seção 10d).
    11. Aba "Usuários" do adm (v0.9.4): grava o ÚLTIMO ACESSO de cada conta (seção 10e),
        barra conta SUSPENSA (login e sessão aberta) e carrega firebase/usuarios-adm.js
        SÓ no Perfil do adm.
    12. SEGURANÇA (v0.9.7, seção 10f): sessão encerrada ("Sair dos outros aparelhos" ou pelo adm),
        sessão do adm/Master vence em 30 dias, limites por dia (cotas) e o registro do adm
        (firebase/registro-adm.js) nos comandos do site.

   SEGURANÇA: a apiKey abaixo PODE ficar pública (é assim no Firebase).
   Quem protege os dados são as REGRAS do banco: firebase/firestore.rules.
   ===================================================================== */

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.14.0/firebase-app.js";
import {
  getAuth, setPersistence, browserLocalPersistence, browserSessionPersistence,
  signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, deleteUser,
  sendPasswordResetEmail, verifyPasswordResetCode, confirmPasswordReset,
  sendEmailVerification, applyActionCode, checkActionCode,
  onAuthStateChanged, updatePassword, verifyBeforeUpdateEmail
} from "https://www.gstatic.com/firebasejs/12.14.0/firebase-auth.js";
import {
  getFirestore, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, writeBatch, serverTimestamp,
  collection, query, where, limit, deleteField, Timestamp
} from "https://www.gstatic.com/firebasejs/12.14.0/firebase-firestore-lite.js";

/* ---------- 1. CONFIGURAÇÃO (cole aqui o bloco do console do Firebase) ----------
   Console → engrenagem → Configurações do projeto → Seus apps → SDOnline Web */
const firebaseConfig = {
  apiKey: "AIzaSyCI9Addm21iAvKF19ojAXA9Sz0iYO5KFd4",
  authDomain: "plataforma-sdonline.firebaseapp.com",
  projectId: "plataforma-sdonline",
  storageBucket: "plataforma-sdonline.firebasestorage.app",
  messagingSenderId: "20030343017",
  appId: "1:20030343017:web:64cd512e1cdf068e4bdff8"
};

// Nomes das coleções do banco (Firestore)
// cadastrosPendentes = dados do cadastro esperando o e-mail ser confirmado (passo 1 de 2)
const COLECAO = { usuarios: "usuarios", documentos: "documentos", configuracoes: "configuracoes", pendentes: "cadastrosPendentes", vitrine: "vitrine",
                  orcamentos: "orcamentos", avisos: "avisos", fotos: "fotos",
                  divulgacoes: "divulgacoes",     // v0.8.2: eventos, grupos e comunicados da Home do prestador
                  avaliacoes: "avaliacoes", avaliacoesFeitas: "avaliacoesFeitas",    // v0.9.1: avaliações (firebase/avaliacoes.js)
                  registros: "registros", cotas: "cotas", denuncias: "denuncias",     // v0.9.7: registro do adm, limites por dia, denúncias
                  // v0.9.7: funcionários (equipes + convites), anti-spam de 7 dias, avisos no celular e rotinas do servidor
                  equipes: "equipes", convites: "convites", contatosPar: "contatosPar", tokensPush: "tokensPush", sistema: "sistema" };
// v0.9.7: funcionários das empresas (login próprio ligado à conta CNPJ) ← MUDE AQUI junto com as regras (área 01c)
const TIPOS_EQUIPE = ["equipe-prestador", "equipe-cnpj"];
// Configurações gerais do site (configuracoes/site no banco; só o adm muda)
// conferirDocumentos: true = confere CPF/CNPJ (dígitos + consulta do CNPJ do prestador)
//                     false = MODO TESTE: aceita qualquer CPF/CNPJ com o tamanho certo
// mostrarDestaques:   true = mostra os destaques · false = ninguém aparece como destaque (v0.8.5)
// pesquisaInicio:     true = caixa de pesquisa na Home dos clientes · false = escondida (v0.9.5, padrão)
const CONFIG_SITE_PADRAO = { conferirDocumentos: true, mostrarDestaques: true, pesquisaInicio: false };
// Tipos que a própria pessoa pode criar (adm só é marcado pelo console)
const TIPOS_CADASTRO = ["cliente-cpf", "cliente-cnpj", "prestador"];
// Campos que a pessoa NÃO pode mudar sozinha (as regras do banco também bloqueiam)
// "aceite" (v0.9.3): só muda pelo pop-up dos Termos (registrarAceite), nunca pelo "Salvar" do perfil
// v0.9.4: suspensão (só o adm) e último acesso (só a seção 10e) também ficam fora do "Salvar"
// v0.9.7: registro do adm, permissões (só o Master), sessões e marca de Master também ficam fora do "Salvar"
const PROTEGIDOS = ["tipo", "documento", "documentoChave", "email", "criadoEm", "tags", "avaliacao", "servicosAnteriores", "cargoBase", "verificado", "cnpjConsulta", "aceite",
                    "suspenso", "suspensoEm", "suspensoMotivo", "ultimoAcesso", "registroAdm", "permissoes", "sessoesDesde", "master", "empresaUid"];
// Versão em vigor dos Termos de Uso e da Política de Privacidade (configuracoes/config.js → legal.versao)
const versaoTermos = () => (window.SD && window.SD.config && window.SD.config.legal && window.SD.config.legal.versao) || "";
// Valor da visita técnica (R$): limite igual ao das regras do banco ← MUDE AQUI
const MAX_VALOR_VISITA = 100000;
// Botões liga/desliga que NÃO são salvos pela própria pessoa (v0.9.4: os da aba Usuários do adm)
const INTERRUPTORES_SO_ADM = ["destaque", "verificado", "conta-ativa"];
// Último acesso (v0.9.4): grava de novo no máximo 1 vez a cada X minutos por conta ← MUDE AQUI
const MINUTOS_ULTIMO_ACESSO = 60;
// Botões do adm que valem para o SITE TODO (salvos em configuracoes/site)
// ← MUDE AQUI junto com configuracoes/interruptores.js (comando: true) e a área 40 das regras
const INTERRUPTORES_DO_SITE = { "conferir-documentos": "conferirDocumentos", "mostrar-destaques": "mostrarDestaques", "pesquisa-inicio": "pesquisaInicio" };
// Chave da "sessão da tela" (mesma de configuracoes/config.js)
const CHAVE_SESSAO = "sd-sessao";
// v0.9.7 · SEGURANÇA ← MUDE AQUI junto com firebase/firestore.rules (área 00)
const DIAS_SESSAO_ADM = 30;                                   // adm/Master: digitar a senha de novo a cada X dias
// Limites por conta, por dia (o dia vira à meia-noite UTC = 21h de Brasília)
const COTAS = { fotos: 40, contatos: 30, denuncias: 5, avaliacoes: 10, convites: 10 };

const configurado = !Object.values(firebaseConfig).some((v) => !v || v === "COLE_AQUI");

/* ---------- 2. MENSAGENS DE ERRO (código do Firebase → texto simples) ---------- */
const ERROS = {
  "auth/invalid-credential": "E-mail ou senha incorretos.",
  "auth/wrong-password": "E-mail ou senha incorretos.",
  "auth/user-not-found": "E-mail ou senha incorretos.",
  "auth/invalid-email": "E-mail inválido.",
  "auth/user-disabled": "Esta conta está bloqueada. Fale com o suporte.",
  "auth/email-already-in-use": "Já existe uma conta com este e-mail. Use \"Esqueceu a senha?\" se precisar.",
  "auth/weak-password": "A senha não segue as regras de segurança.",
  "auth/password-does-not-meet-requirements": "A senha não segue as regras de segurança.",
  "auth/too-many-requests": "Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.",
  "auth/network-request-failed": "Sem conexão com o servidor. Verifique a internet e tente de novo.",
  "auth/requires-recent-login": "Por segurança, saia da conta e entre de novo antes de fazer isso.",
  "auth/expired-action-code": "Este link passou do prazo. Peça um novo.",
  "auth/invalid-action-code": "Este link não é válido ou já foi usado. Peça um novo.",
  "auth/operation-not-allowed": "Login por e-mail desligado no Firebase (Authentication → Método de login).",
  "auth/unauthorized-domain": "Este endereço do site não está autorizado no Firebase (Authentication → Configurações → Domínios autorizados).",
  "permission-denied": "Ação não permitida.",
  "unavailable": "Sem conexão com o servidor. Verifique a internet e tente de novo.",
  DOCUMENTO_EM_USO: "Este CPF/CNPJ já tem uma conta. Use \"Esqueceu o login?\" ou fale com o suporte.",
  NAO_CONFIGURADO: "O login ainda não está disponível: o Firebase não foi configurado (firebase/firebase.js).",
  SEM_LOGIN: "Sua sessão terminou. Entre de novo.",
  CADASTRO_INCOMPLETO: "Não encontramos os dados desta conta (o cadastro ficou incompleto ou a conta foi excluída). O login foi apagado: crie a conta de novo, se quiser.",
  SESSAO_ENCERRADA: "Sua sessão neste aparelho foi encerrada (\"Sair dos outros aparelhos\" ou pela equipe da S.D). Entre de novo.",
  SESSAO_ADM: `Por segurança, contas de administrador entram de novo com a senha a cada ${DIAS_SESSAO_ADM} dias.`,
  MASTER_PROTEGIDO: "A conta Master não pode ser excluída pelo site. Para trocar de Master, siga docs/seguranca-adm.md.",
  // v0.9.7: arquivo de imagem conferido pelo TIPO REAL (começo do arquivo), não só pelo nome
  TIPO_INVALIDO: "Este arquivo não é uma imagem JPG, PNG ou WEBP de verdade (o nome pode enganar). Escolha outra foto.",
  ARQUIVO_GRANDE: "Arquivo grande demais (máximo de 15 MB). Escolha outra foto ou tire um print dela.",
  ARQUIVO_VAZIO: "O arquivo está vazio ou não pôde ser lido.",
  FOTO_GRANDE_DEMAIS: "A foto tem pixels demais para reduzir no aparelho (máximo de 50 megapixels). Escolha outra.",
  COTA_EXCEDIDA: "Você chegou ao limite de hoje para esta ação (proteção contra abuso). Tente de novo amanhã ou fale com o Suporte.",
  EMAIL_NAO_CONFIRMADO: "Falta confirmar o e-mail. Abra o link que enviamos (confira também o spam) para concluir o cadastro.",
  SEM_CADASTRO_PENDENTE: "Não encontramos um cadastro esperando confirmação. Crie a conta de novo.",
  ACEITE_OBRIGATORIO: "Para criar a conta, marque que leu e aceita os Termos de Uso.",
  CONTA_SUSPENSA: "Esta conta está suspensa. Fale com o Suporte para saber o motivo e como reativar.",
  // v0.9.7: anti-spam de 7 dias, funcionários e avisos no celular
  CONTATO_RECENTE: "Você já chamou este prestador para este tipo de serviço há menos de 7 dias e o contato ainda está aberto. Acompanhe em \"Em orçamento\" ou fale com ele pelo WhatsApp.",
  SEM_PERMISSAO_EQUIPE: "Sua conta de funcionário não tem permissão para isto. Peça ao responsável pela empresa.",
  EQUIPE_REMOVIDA: "Seu acesso à empresa foi pausado ou removido pelo responsável.",
  CONVITE_INVALIDO: "Convite não encontrado: ele foi cancelado, já foi usado ou o link está incompleto. Peça um novo ao responsável.",
  CONVITE_VENCIDO: "Este convite passou do prazo de 7 dias. Peça um novo ao responsável.",
  CONVITE_OUTRO_EMAIL: "Este convite é para outro e-mail. Saia e entre (ou crie o acesso) com o e-mail que recebeu o convite.",
  JA_TEM_CONTA: "Este e-mail já tem uma conta na S.D. Para entrar na equipe, peça o convite para outro e-mail.",
  EQUIPE_CHEIA: "Limite de funcionários atingido. Remova alguém antes de convidar outra pessoa.",
  PUSH_INDISPONIVEL: "Este navegador não aceita avisos no celular. No iPhone, adicione a S.D à Tela de Início e abra por lá.",
  PUSH_NEGADO: "Os avisos foram bloqueados neste navegador. Libere em Configurações do navegador → Notificações e tente de novo."
};
const mensagemErro = (e) => ERROS[(e && e.code) || e] || "Não foi possível concluir agora. Tente de novo em instantes.";
// Erro com código próprio (para as telas tratarem)
const erro = (codigo) => Object.assign(new Error(ERROS[codigo] || codigo), { code: codigo });

/* ---------- 3. SESSÃO DA TELA (lida por configuracoes/config.js) ----------
   Guarda só { uid, tipo, nome }. NUNCA senha. Serve para a NavBar e o menu
   aparecerem certos sem esperar o Firebase. Quem protege é o banco. */
const sessaoTela = {
  ler() {
    for (const area of [sessionStorage, localStorage]) {
      try { const s = JSON.parse(area.getItem(CHAVE_SESSAO) || "null"); if (s) return s; } catch (_) { /* sem armazenamento */ }
    }
    return null;
  },
  gravar(s, manter) {
    this.limpar();
    try { (manter ? localStorage : sessionStorage).setItem(CHAVE_SESSAO, JSON.stringify(s)); } catch (_) { /* sem armazenamento */ }
  },
  limpar() {
    [sessionStorage, localStorage].forEach((a) => { try { a.removeItem(CHAVE_SESSAO); } catch (_) { /* sem armazenamento */ } });
  }
};

// Nome curto para a NavBar (primeiro nome ou nome da empresa)
function nomeCurto(dados) {
  if (!dados) return "";
  if (dados.nome) return String(dados.nome).trim().split(/\s+/)[0];
  return dados.nomeFantasia || dados.razaoSocial || dados.responsavelNome || "";
}

/* ---------- 4. CONEXÃO ---------- */
let auth = null, db = null;
if (configurado) {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  auth.languageCode = "pt-BR";               // e-mails e mensagens do Firebase em português
  db = getFirestore(app);
} else {
  console.warn("[S.D] firebase.js: preencha o firebaseConfig (bloco 1) para ligar o login.");
}

// Espera o Firebase dizer se há alguém logado (1ª resposta)
const pronto = configurado
  ? new Promise((ok) => { const parar = onAuthStateChanged(auth, (u) => { parar(); ok(u); }); })
  : Promise.resolve(null);

/* ---------- 5. DADOS DO PERFIL (coleção "usuarios") ---------- */
let cacheDados = { uid: null, promessa: null };

async function meusDados(forcar = false) {
  await pronto;
  const u = auth && auth.currentUser;
  if (!u) return null;
  if (forcar || cacheDados.uid !== u.uid || !cacheDados.promessa) {
    cacheDados = {
      uid: u.uid,
      promessa: getDoc(doc(db, COLECAO.usuarios, u.uid)).then((s) => (s.exists() ? { uid: u.uid, ...s.data() } : null))
    };
  }
  try { return await cacheDados.promessa; }
  catch (e) { cacheDados.promessa = null; throw e; }
}

// Salva só campos permitidos (os protegidos são retirados aqui e bloqueados no banco)
async function atualizarCampos(campos) {
  await pronto;
  const u = auth && auth.currentUser;
  if (!u) throw erro("SEM_LOGIN");
  const limpo = {};
  for (const [chave, valor] of Object.entries(campos || {})) {
    if (PROTEGIDOS.includes(chave) || chave.startsWith("_") || valor === undefined) continue;
    limpo[chave] = valor;
  }
  if (!Object.keys(limpo).length) return;
  // null = apagar o campo do banco (ex.: remover a foto, trocar "horario" antigo pelo novo)
  Object.keys(limpo).forEach((k) => { if (limpo[k] === null) limpo[k] = deleteField(); });
  limpo.atualizadoEm = serverTimestamp();
  await updateDoc(doc(db, COLECAO.usuarios, u.uid), limpo);
  cacheDados.promessa = null;                          // próxima leitura busca de novo
}

/* ---------- 5b. EM NOME DE QUEM (v0.9.7: funcionários das empresas) ----------
   O funcionário (equipe-prestador / equipe-cnpj) tem login próprio e age em nome da EMPRESA
   nas telas de contatos, orçamentos, avisos e avaliações. ator() devolve:
     conta comum → { uid, tipo, nome, funcionario: false, dados }
     funcionário → { uid: empresa, tipo: tipo da empresa, nome, regiao, funcionario: true, ativo, permissoes, dados }
                   (removido pela empresa → uid: null, removido: true)
   pode(ator, "contatos"|"avaliacoes") → a tela mostra ou esconde. Quem confere é o banco (regras 01c). */
let cacheAtor = { uid: null, promessa: null };
async function ator(forcar = false) {
  const eu = await meusDados(forcar);
  if (!eu) return null;
  if (!TIPOS_EQUIPE.includes(eu.tipo)) return { uid: eu.uid, tipo: eu.tipo, nome: nomeCurto(eu), funcionario: false, ativo: true, permissoes: null, dados: eu };
  if (forcar || cacheAtor.uid !== eu.uid || !cacheAtor.promessa) {
    cacheAtor = {
      uid: eu.uid,
      promessa: getDoc(doc(db, COLECAO.equipes, `${eu.empresaUid}_${eu.uid}`)).then((s) => (s.exists() ? s.data() : null)).catch(() => null)
    };
  }
  const e = await cacheAtor.promessa;
  if (!e) return { uid: null, tipo: null, nome: "", funcionario: true, removido: true, ativo: false, permissoes: {}, dados: eu };
  return {
    uid: e.empresaUid, tipo: e.empresaTipo, nome: e.empresaNome || "", regiao: e.empresaRegiao || "",
    funcionario: true, ativo: e.ativo === true, permissoes: e.permissoes || {}, dados: eu
  };
}
const podeComo = (a, permissao) => !!(a && a.uid && (!a.funcionario || (a.ativo && a.permissoes && a.permissoes[permissao] === true)));
// Convite de funcionário guardado neste aparelho (entre criar o acesso e confirmar o e-mail)
const CHAVE_CONVITE = "sd-convite";
const conviteGuardado = () => { try { return localStorage.getItem(CHAVE_CONVITE) || ""; } catch (_) { return ""; } };

/* ---------- 6. ENTRAR, CRIAR CONTA, SAIR ---------- */
const persistencia = (manter) => setPersistence(auth, manter ? browserLocalPersistence : browserSessionPersistence);

// Entra e devolve { tipo, nome }. manter = "Continuar conectado"
async function entrar(email, senha, manter) {
  if (!configurado) throw erro("NAO_CONFIGURADO");
  await persistencia(manter);
  await signInWithEmailAndPassword(auth, String(email).trim().toLowerCase(), senha);
  let dados = await meusDados(true);
  if (!dados) {                                       // login sem perfil
    if (await lerPendente()) {
      // Passo 2 do cadastro: com o e-mail confirmado, cria o perfil agora.
      // Sem confirmar: continua conectado (para reenviar o e-mail) e avisa.
      if (!(await emailConfirmadoAgora())) throw erro("EMAIL_NAO_CONFIRMADO");
      await concluirCadastro();
      dados = await meusDados(true);
    } else {
      // Cadastro interrompido (sem dados guardados): libera o e-mail para um novo cadastro
      try { await deleteUser(auth.currentUser); } catch (_) { await signOut(auth); }
      throw erro("CADASTRO_INCOMPLETO");
    }
  }
  // v0.9.4: conta suspensa pelo adm → não entra (as regras do banco também bloqueiam tudo)
  if (dados.suspenso === true) {
    await sair();
    throw erro("CONTA_SUSPENSA");
  }
  registrarAcesso(dados, true);
  sessaoTela.gravar({ uid: dados.uid, tipo: dados.tipo, nome: nomeCurto(dados) }, manter);
  return { tipo: dados.tipo, nome: nomeCurto(dados), emailConfirmado: auth.currentUser.emailVerified };
}

/* Cria o login. Se o e-mail já tiver um login SEM perfil (cadastro que parou no meio)
   e a senha for a mesma, reaproveita esse login em vez de dar "e-mail em uso". */
async function criarOuReaproveitarLogin(email, senha) {
  try {
    return await createUserWithEmailAndPassword(auth, email, senha);
  } catch (e) {
    if (e.code !== "auth/email-already-in-use") throw e;
    let cred;
    try { cred = await signInWithEmailAndPassword(auth, email, senha); } catch (_) { throw e; }
    const perfil = await getDoc(doc(db, COLECAO.usuarios, cred.user.uid)).catch(() => null);
    if (perfil && !perfil.exists()) return cred;      // login órfão → continua o cadastro
    await signOut(auth);
    throw e;                                          // conta completa: e-mail realmente em uso
  }
}

/* ---------- CADASTRO EM 2 PASSOS (padrão 13/11/2026) ----------
   Passo 1 (cadastrar): cria o login, guarda os dados em cadastrosPendentes/{uid}
            e envia o link de confirmação. NÃO reserva o CPF/CNPJ ainda.
   Passo 2 (concluirCadastro): com o e-mail confirmado, cria o perfil + a reserva
            do CPF/CNPJ no MESMO envio e apaga o pendente. Acontece sozinho ao
            clicar no link (mesmo aparelho) ou ao entrar com e-mail e senha.
   Assim, ninguém com e-mail falso consegue reservar o CPF/CNPJ de outra pessoa. */

// dados = { tipo: "cliente-cpf" | "cliente-cnpj" | "prestador", email, senha, documento, ...outros campos }
async function cadastrar(dados) {
  if (!configurado) throw erro("NAO_CONFIGURADO");
  const { senha, ...resto } = dados;
  if (!TIPOS_CADASTRO.includes(resto.tipo)) throw erro("permission-denied");
  // Aceite dos Termos (v0.9.3): a tela manda true; aqui vira { versão, hora do servidor }.
  // Vai junto com os dados do passo 1 e passa para o perfil no passo 2 (regras áreas 10 e 20).
  if (resto.aceite !== true || !versaoTermos()) throw erro("ACEITE_OBRIGATORIO");
  resto.aceite = { versao: versaoTermos(), em: serverTimestamp() };
  const email = String(resto.email).trim().toLowerCase();

  await persistencia(false);
  const cred = await criarOuReaproveitarLogin(email, senha);
  try {
    await setDoc(doc(db, COLECAO.pendentes, cred.user.uid), { dados: { ...resto, email }, criadoEm: serverTimestamp() });
  } catch (e) {
    try { await deleteUser(cred.user); } catch (_) { await signOut(auth); }
    throw e;
  }
  try { await sendEmailVerification(cred.user); } catch (_) { /* a tela tem "Reenviar" */ }
  return { pendente: true, email };
}

// Lê os dados guardados no passo 1 (null = não há cadastro esperando)
async function lerPendente() {
  await pronto;
  const u = auth && auth.currentUser;
  if (!u) return null;
  try {
    const s = await getDoc(doc(db, COLECAO.pendentes, u.uid));
    return s.exists() ? s.data().dados : null;
  } catch (_) { return null; }
}

// Confere no servidor se o e-mail já foi confirmado (o link pode ter sido aberto em outro aparelho)
async function emailConfirmadoAgora() {
  const u = auth && auth.currentUser;
  if (!u) return false;
  try { await u.reload(); } catch (_) { /* sem internet */ }
  if (!auth.currentUser.emailVerified) return false;
  await auth.currentUser.getIdToken(true);             // regras do banco passam a ver "e-mail confirmado"
  return true;
}

// Passo 2: cria perfil + reserva do CPF/CNPJ (tudo ou nada) e apaga o pendente.
// Uma vez só por vez (o link do e-mail e a conferência da sessão podem chamar juntos).
let concluindo = null;
function concluirCadastro() {
  if (!concluindo) concluindo = concluirCadastroAgora().finally(() => { concluindo = null; });
  return concluindo;
}
async function concluirCadastroAgora() {
  await pronto;
  const u = auth && auth.currentUser;
  if (!u) throw erro("SEM_LOGIN");
  const dados = await lerPendente();
  if (!dados) throw erro("SEM_CADASTRO_PENDENTE");
  if (!(await emailConfirmadoAgora())) throw erro("EMAIL_NAO_CONFIRMADO");

  const prefixo = dados.tipo === "cliente-cpf" ? "cpf" : "cnpj";
  const chave = `${prefixo}-${dados.documento}`;
  const lote = writeBatch(db);
  const perfil = { ...dados, email: u.email, documentoChave: chave, criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp() };
  lote.set(doc(db, COLECAO.usuarios, u.uid), perfil);
  lote.set(doc(db, COLECAO.documentos, chave), { uid: u.uid, tipo: dados.tipo, criadoEm: serverTimestamp() });
  lote.delete(doc(db, COLECAO.pendentes, u.uid));
  try {
    await lote.commit();
  } catch (e) {
    if (e && e.code === "permission-denied") {
      // Já foi concluído (outra aba/aparelho)? Então está tudo certo.
      cacheDados = { uid: null, promessa: null };
      const ja = await meusDados(true).catch(() => null);
      if (ja) return { tipo: ja.tipo, nome: nomeCurto(ja) };
      // O CPF/CNPJ ganhou dono antes (ou é inválido): libera o e-mail para cadastrar de novo
      try { await deleteDoc(doc(db, COLECAO.pendentes, u.uid)); } catch (_) { /* segue */ }
      try { await deleteUser(u); } catch (_) { await signOut(auth); }
      throw erro("DOCUMENTO_EM_USO");
    }
    throw e;
  }
  cacheDados = { uid: null, promessa: null };
  const salvo = await meusDados(true);
  const manter = (() => { try { return !!localStorage.getItem(CHAVE_SESSAO); } catch (_) { return false; } })();
  sessaoTela.gravar({ uid: u.uid, tipo: salvo.tipo, nome: nomeCurto(salvo) }, manter);
  return { tipo: salvo.tipo, nome: nomeCurto(salvo) };
}

// Situação do cadastro de quem está conectado (para a tela de login)
async function estadoCadastro() {
  await pronto;
  const u = auth && auth.currentUser;
  if (!u) return { logado: false };
  const perfil = await meusDados().catch(() => null);
  const pendente = perfil ? null : await lerPendente();
  return { logado: true, email: u.email, perfil: !!perfil, pendente: !!pendente, emailConfirmado: u.emailVerified };
}

async function sair() {
  sessaoTela.limpar();
  cacheDados = { uid: null, promessa: null };
  if (configurado) await signOut(auth);
}

async function reenviarVerificacao() {
  await pronto;
  if (!auth || !auth.currentUser) throw erro("SEM_LOGIN");
  await sendEmailVerification(auth.currentUser);
}

async function emailConfirmado() {
  await pronto;
  return !!(auth && auth.currentUser && auth.currentUser.emailVerified);
}

/* ---------- 7. CONTA: TROCAR SENHA, TROCAR E-MAIL, EXCLUIR ---------- */
async function trocarSenha(nova) {
  await pronto;
  if (!auth || !auth.currentUser) throw erro("SEM_LOGIN");
  await updatePassword(auth.currentUser, nova);
}

// O e-mail só muda DEPOIS que a pessoa clicar no link enviado ao e-mail novo
async function trocarEmail(novo) {
  await pronto;
  if (!auth || !auth.currentUser) throw erro("SEM_LOGIN");
  await verifyBeforeUpdateEmail(auth.currentUser, String(novo).trim().toLowerCase());
}

// Apaga perfil, reserva do CPF/CNPJ e o login (nessa ordem)
async function excluirConta() {
  await pronto;
  const u = auth && auth.currentUser;
  if (!u) throw erro("SEM_LOGIN");
  const dados = await meusDados(true);
  // v0.9.7: a conta Master não é excluída pelo site (as regras também barram)
  if (dados && dados.master === true) throw erro("MASTER_PROTEGIDO");
  // Contatos/orçamentos e avisos da pessoa (LGPD): apaga o que as regras permitem.
  // O que não puder (ex.: serviço em andamento do prestador) é apagado no prazo de 1 ano.
  if (Date.now() - new Date(u.metadata.lastSignInTime).getTime() <= 5 * 60 * 1000) {
    for (const [colecao, campo] of [[COLECAO.orcamentos, dados && dados.tipo === "prestador" ? "prestadorUid" : "clienteUid"], [COLECAO.avisos, "para"]]) {
      try {
        const r = await getDocs(query(collection(db, colecao), where(campo, "==", u.uid)));
        await Promise.all(r.docs.map((d) => deleteDoc(d.ref).catch(() => null)));
      } catch (_) { /* segue */ }
    }
  }
  const lote = writeBatch(db);
  if (dados && dados.documentoChave) lote.delete(doc(db, COLECAO.documentos, dados.documentoChave));
  if (dados && dados.tipo === "prestador") lote.delete(doc(db, COLECAO.vitrine, u.uid));   // cartão público some junto
  lote.delete(doc(db, COLECAO.usuarios, u.uid));
  lote.delete(doc(db, COLECAO.pendentes, u.uid));     // se existir (cadastro esperando confirmação)
  lote.delete(doc(db, COLECAO.cotas, u.uid));         // v0.9.7: limites por dia (se existir)
  lote.delete(doc(db, COLECAO.tokensPush, u.uid));    // v0.9.7: aparelhos com avisos no celular (se existir)
  // v0.9.7: funcionário sai da equipe · dono apaga a equipe e os convites · anti-spam (contatosPar) da conta
  if (dados && TIPOS_EQUIPE.includes(dados.tipo)) lote.delete(doc(db, COLECAO.equipes, `${dados.empresaUid}_${u.uid}`));
  for (const [colecao, campo] of [[COLECAO.equipes, "empresaUid"], [COLECAO.convites, "empresaUid"], [COLECAO.contatosPar, "clienteUid"], [COLECAO.contatosPar, "prestadorUid"]]) {
    if (dados && TIPOS_EQUIPE.includes(dados.tipo)) break;
    try {
      const r = await getDocs(query(collection(db, colecao), where(campo, "==", u.uid), limit(200)));
      r.docs.forEach((d) => lote.delete(d.ref));
    } catch (_) { /* nada ou sem permissão: segue */ }
  }
  // Fotos da pessoa (coleção "fotos") somem junto (LGPD: apagar tudo)
  try {
    const fotos = await getDocs(query(collection(db, COLECAO.fotos), where("dono", "==", u.uid)));
    fotos.docs.slice(0, 400).forEach((f) => lote.delete(f.ref));
  } catch (_) { /* sem fotos ou sem permissão: segue */ }
  // v0.9.1: avaliações (cliente: as que fez · prestador: as que recebeu) somem no MESMO envio
  try {
    const av = await import("./avaliacoes.js");
    await av.apagarDaConta(lote, u.uid, dados && dados.tipo);
  } catch (_) { /* sem avaliações ou sem permissão: segue */ }
  // Confere antes se o login aceita ser apagado agora (pede login recente)
  if (Date.now() - new Date(u.metadata.lastSignInTime).getTime() > 5 * 60 * 1000) throw erro("auth/requires-recent-login");
  await lote.commit();
  await deleteUser(u);
  sessaoTela.limpar();
  cacheDados = { uid: null, promessa: null };
}

/* ---------- 7b. PONTO NO MAPA (endereço → latitude/longitude) ----------
   Grátis e sem chave: Nominatim (OpenStreetMap). Regras de uso: no máximo
   1 pedido por segundo para o site TODO e nada de busca automática enquanto
   digita. Por isso só é chamado quando o ENDEREÇO MUDA (ao salvar o perfil)
   ou uma vez, se o perfil ainda não tiver ponto. O resultado fica salvo no
   perfil ("local") e não é pedido de novo.
   https://operations.osmfoundation.org/policies/nominatim/ */
const GEO = {
  url: "https://nominatim.openstreetmap.org/search",
  casas: 4,                // 4 casas ≈ 11 m (perfil, privado)
  casasVitrine: 3          // 3 casas ≈ 110 m (cartão público do prestador: protege quem trabalha em casa)
};
const arredondar = (n, casas) => Math.round(n * 10 ** casas) / 10 ** casas;
let ultimoGeo = 0;
async function buscarPonto(params) {
  const espera = 1100 - (Date.now() - ultimoGeo);       // 1 pedido por segundo
  if (espera > 0) await new Promise((r) => setTimeout(r, espera));
  ultimoGeo = Date.now();
  const url = `${GEO.url}?${new URLSearchParams({ format: "jsonv2", limit: "1", countrycodes: "br", ...params })}`;
  const r = await fetch(url, { headers: { "Accept-Language": "pt-BR" } });
  if (!r.ok) return null;
  const lista = await r.json();
  return lista && lista[0] ? { lat: Number(lista[0].lat), lng: Number(lista[0].lon) } : null;
}
// Tenta rua + número; se não achar, o centro da cidade (precisao: "rua" | "cidade")
async function geocodificar(p) {
  if (!p || !p.cidade || !p.uf) return null;
  try {
    const rua = [p.numero, p.endereco].filter(Boolean).join(" ");
    let ponto = rua ? await buscarPonto({ street: rua, city: p.cidade, state: p.uf, country: "Brasil" }) : null;
    if (ponto) return { ...ponto, precisao: "rua" };
    ponto = await buscarPonto({ city: p.cidade, state: p.uf, country: "Brasil" });
    return ponto ? { ...ponto, precisao: "cidade" } : null;
  } catch (_) { return null; }                          // sem internet / serviço fora do ar
}
// Calcula e salva o ponto do perfil logado. Devolve true se salvou.
async function atualizarLocal(perfil) {
  const ponto = await geocodificar(perfil);
  if (!ponto) return false;
  const local = { lat: arredondar(ponto.lat, GEO.casas), lng: arredondar(ponto.lng, GEO.casas), precisao: ponto.precisao };
  try {
    await atualizarCampos({ local });
    if (perfil) perfil.local = local;
    document.dispatchEvent(new CustomEvent("sd:local-atualizado", { detail: local }));
    return true;
  } catch (_) { return false; }
}

/* ---------- 7c. VITRINE DO PRESTADOR (coleção "vitrine") ----------
   Cópia PÚBLICA e resumida do perfil do prestador, lida pelos clientes na
   busca (localizar-prestador) e no perfil público. Atualizada sozinha sempre
   que o prestador abre ou salva o perfil. Só o próprio prestador escreve;
   só clientes (CPF/CNPJ), o adm e o dono leem (regras do banco). */
function montarVitrine(p, interruptores) {
  const ligado = (id, padrao) => (interruptores && id in interruptores ? !!interruptores[id] : padrao);
  const principal = (p.telefones || []).find((t) => t.principal);
  const v = {
    nome: String(p.nomeFantasia || p.razaoSocial || "").slice(0, 120),
    areaAtuacao: p.areaAtuacao || "",
    especialidades: (p.especialidades || []).slice(0, 8),
    categorias: window.SD ? window.SD.categoriasDe(p.areaAtuacao, p.especialidades) : [],
    sobre: p.sobre || "",
    anoInicio: p.anoInicio || "",
    emergencia: !!p.emergencia,
    // Visita técnica (aviso ao cliente antes do WhatsApp e filtro de preço). Não informado = sem o campo.
    raioKm: Number(p.raioKm) || 0,
    cidadesAtendidas: (p.cidadesAtendidas || []).slice(0, 20),
    bairro: p.bairro || "", cidade: p.cidade || "", uf: p.uf || "",
    foto: p.foto || "",
    // WhatsApp só de quem ligou "Mostrar meus contatos"
    whatsapp: ligado("mostrar-contatos", true) && principal ? String(principal.numero || "") : "",
    // Localização desligada = some do mapa (sem ponto)
    localizacao: ligado("localizacao", true) && !!p.local,
    atualizadoEm: serverTimestamp()
  };
  if (p.horarioAtendimento) v.horarioAtendimento = p.horarioAtendimento;
  if (typeof p.cobraVisita === "boolean") {
    v.cobraVisita = p.cobraVisita;
    v.valorVisita = p.cobraVisita ? Math.min(Math.max(Number(p.valorVisita) || 0, 0), MAX_VALOR_VISITA) : 0;
  }
  // Fotos de trabalhos: só a lista { id, legenda } (a imagem fica na coleção "fotos")
  // (cópia exata do perfil: as regras conferem que é igual ao salvo — v0.8.4)
  if (Array.isArray(p.fotosTrabalho)) v.fotosTrabalho = p.fotosTrabalho;
  if (v.localizacao) { v.lat = arredondar(p.local.lat, GEO.casasVitrine); v.lng = arredondar(p.local.lng, GEO.casasVitrine); }
  // v0.9.4: selo e destaque que o ADM marcou no perfil (as regras conferem que são iguais aos do perfil)
  if (p.verificado === true) v.verificado = true;
  if (p.interruptores && p.interruptores.destaque === true) v.destaque = true;
  return v;
}
// v0.8.4: monta SÓ com o perfil SALVO no banco (lido de novo). As regras conferem que
// listas, horário e fotos são iguais aos do perfil; dados só da tela seriam recusados.
async function publicarVitrine(perfil) {
  await pronto;
  const u = auth && auth.currentUser;
  if (!u || !perfil) return false;
  const dados = await meusDados(true).catch(() => null);
  if (!dados || dados.tipo !== "prestador") return false;
  try {
    const v = montarVitrine(dados, dados.interruptores);
    // v0.9.2: "Serviços concluídos" é somado pelo CLIENTE ao confirmar o serviço → aqui só repete o valor atual
    // v0.9.6: "resposta" (tempo de resposta) é gravado pelo ADM (aba Indicadores) → também só repete
    const atual = await getDoc(doc(db, COLECAO.vitrine, u.uid)).catch(() => null);
    if (atual && atual.exists()) ["servicosConcluidos", "ultimoPrestado", "resposta"].forEach((c) => { if (c in atual.data()) v[c] = atual.data()[c]; });
    await setDoc(doc(db, COLECAO.vitrine, u.uid), v);
    return true;
  } catch (e) { console.warn("[S.D] Vitrine não atualizada:", e.code || e); return false; }
}
// Prestadores de um tipo de serviço (id da categoria). Só clientes e adm conseguem ler.
// Sem categoria = todos (Home: "Prestadores perto de você"), até 50.
async function listarPrestadores(categoria) {
  await pronto;
  const q = categoria
    ? query(collection(db, COLECAO.vitrine), where("categorias", "array-contains", categoria))
    : query(collection(db, COLECAO.vitrine), limit(50));
  const [r, cfg] = await Promise.all([getDocs(q), configSite()]);
  // v0.9.4: prestador suspenso pelo adm some da busca e da Home
  return r.docs.map((d) => ({ id: d.id, ...d.data() })).filter((p) => p.suspenso !== true).map((p) => semDestaque(marcas(p), cfg));
}
async function lerVitrine(uid) {
  await pronto;
  const [s, cfg] = await Promise.all([getDoc(doc(db, COLECAO.vitrine, uid)), configSite()]);
  if (!s.exists() || s.data().suspenso === true) return null;         // v0.9.4: suspenso = "não disponível"
  return semDestaque(marcas({ id: s.id, ...s.data() }), cfg);
}
// v0.9.4: marcas do adm na vitrine (verificado / destaque) → etiquetas da tela (tags)
function marcas(p) {
  const tags = Array.isArray(p.tags) ? p.tags.slice() : [];
  if (p.destaque === true && !tags.includes("destaque")) tags.push("destaque");
  if (p.verificado === true && !tags.includes("verificado")) tags.push("verificado");
  p.tags = tags;
  return p;
}
// v0.8.5: comando "Mostrar destaques" desligado → tira a marca de destaque de todos (só na tela)
function semDestaque(p, cfg) {
  if (cfg && cfg.mostrarDestaques === false && Array.isArray(p.tags)) p.tags = p.tags.filter((t) => t !== "destaque");
  return p;
}

/* ---------- 8. ESQUECI A SENHA (pop-up do site) ---------- */
async function solicitarLinkSenha(email) {
  if (!configurado) throw erro("NAO_CONFIGURADO");
  await sendPasswordResetEmail(auth, String(email).trim().toLowerCase());
}
async function validarLinkSenha(codigo) {
  if (!configurado) throw erro("NAO_CONFIGURADO");
  return verifyPasswordResetCode(auth, codigo);        // devolve o e-mail da conta
}
async function redefinirSenha(codigo, nova) {
  if (!configurado) throw erro("NAO_CONFIGURADO");
  await confirmPasswordReset(auth, codigo, nova);
  await sair();                                        // entra de novo com a senha nova
}

/* ---------- 9. LINKS DOS E-MAILS (?mode=...&oobCode=...) ----------
   No console (Authentication → Modelos → editar → "Personalizar URL de ação")
   o endereço é a página de login. Aqui cada tipo de link é tratado. */
function avisar(tipo, texto) {
  const caixa = document.getElementById("aviso");
  if (!caixa) return;
  if (window.SDUtil) window.SDUtil.mostrarMensagem(caixa, tipo, texto);
  else { caixa.className = `mensagem ${tipo}`; caixa.textContent = texto; }
}

async function tratarLinkDoEmail() {
  const p = new URLSearchParams(location.search);
  const modo = p.get("mode"), codigo = p.get("oobCode");
  if (!modo || !codigo) return;
  // Tira o código da barra de endereço (não fica no histórico)
  history.replaceState(null, "", location.pathname);
  if (!configurado) return;

  if (modo === "resetPassword") {
    // O pop-up "Criar nova senha" (login-cadastro/recuperacao.js) lê o #redefinir=
    location.hash = "redefinir=" + codigo;
    return;
  }
  try {
    if (modo === "verifyEmail") {
      await applyActionCode(auth, codigo);
      await pronto;
      document.getElementById("sd-aviso-email")?.remove();
      if (!auth.currentUser) {
        avisar("sucesso", "E-mail confirmado! Para concluir o cadastro, entre com seu e-mail e senha aqui (ou volte à aba do cadastro e clique em \"Já cliquei no link\").");
        return;
      }
      await emailConfirmadoAgora();
      if (await lerPendente()) {                        // passo 2 do cadastro
        await concluirCadastro();
        const url = new URL(location.href);
        url.search = "?conta=criada";
        location.replace(url.href);
        return;
      }
      avisar("sucesso", "E-mail confirmado. Obrigado!");
    } else if (modo === "verifyAndChangeEmail") {
      await applyActionCode(auth, codigo);
      await sair();
      avisar("sucesso", "E-mail alterado. Entre de novo usando o e-mail novo.");
    } else if (modo === "recoverEmail") {
      await checkActionCode(auth, codigo);
      await applyActionCode(auth, codigo);
      await sair();
      avisar("atencao", "O e-mail antigo da conta foi restaurado. Se não foi você que pediu a troca, use \"Esqueceu a senha?\" agora para criar uma senha nova.");
    }
  } catch (e) {
    avisar("erro", mensagemErro(e));
  }
}

/* ---------- 10. SESSÃO DA TELA = FIREBASE ----------
   Se a tela mostra "logado" mas o Firebase não (ou o contrário), corrige e
   recarrega a página uma vez. Também mantém o e-mail do banco igual ao do login. */
async function sincronizarSessao() {
  const params = new URLSearchParams(location.search);
  if (params.get("sair") === "1") { await sair(); return; }   // config.js já limpou a tela

  const u = await pronto;
  const tela = sessaoTela.ler();
  const logadoNaTela = document.body && document.body.dataset.logado === "sim";
  let correta = null;

  if (u) {
    let dados = null;
    try { dados = await meusDados(); } catch (_) { return; }   // sem internet: não mexe
    if (!dados && (await lerPendente())) {
      // Cadastro esperando o e-mail: se já confirmou (até em outro aparelho), conclui agora
      if (await emailConfirmadoAgora()) {
        try { await concluirCadastro(); location.reload(); } catch (e) { console.warn("[S.D] Cadastro não concluído:", e.code || e); }
      }
      return;                                          // continua conectado, sem perfil na tela
    }
    if (!dados && (conviteGuardado() || (document.body && document.body.dataset.recurso === "convite"))) {
      // v0.9.7: acesso de funcionário criado, esperando aceitar o convite → página do convite (sem sair)
      if (conviteGuardado() && document.body && document.body.dataset.recurso !== "convite" && window.SD && window.SD.urlPagina) {
        location.replace(window.SD.urlPagina("convite") + "?c=" + encodeURIComponent(conviteGuardado()));
      }
      return;
    }
    if (!dados) { await sair(); }
    else if (dados.suspenso === true) {
      // v0.9.4: conta suspensa com a sessão aberta → sai e mostra o aviso no login
      await sair();
      const login = window.SD ? window.SD.urlPagina("login") : "../login-cadastro/index.html";
      if (new URLSearchParams(location.search).get("conta") !== "suspensa") location.replace(login + "?conta=suspensa");
      return;
    }
    else if (await sessaoVencida(dados)) {
      // v0.9.7: sessão encerrada ("Sair dos outros aparelhos"/adm) ou adm há mais de 30 dias sem digitar a senha
      return;
    }
    else {
      correta = { uid: u.uid, tipo: dados.tipo, nome: nomeCurto(dados) };
      registrarAcesso(dados);                            // v0.9.4: último acesso (no máximo 1 vez por hora)
      // E-mail trocado pelo link → atualiza o banco
      if (u.email && dados.email !== u.email) {
        try { await updateDoc(doc(db, COLECAO.usuarios, u.uid), { email: u.email, atualizadoEm: serverTimestamp() }); } catch (_) { /* tenta na próxima */ }
      }
      // v0.9.3: ainda não aceitou a versão atual dos Termos → pop-up (seção 10d)
      avisoTermosGlobal(dados);
    }
  }

  const igual = (a, b) => (!a && !b) || (a && b && a.uid === b.uid && a.tipo === b.tipo && a.nome === b.nome);
  if (igual(tela, correta) && logadoNaTela === !!correta) return;

  if (correta) {
    const manter = (() => { try { return !!localStorage.getItem(CHAVE_SESSAO); } catch (_) { return false; } })();
    sessaoTela.gravar(correta, manter || !tela);
  } else sessaoTela.limpar();

  // Recarrega no máximo 1 vez a cada 10 s (evita ficar em ciclo)
  try {
    const ultima = Number(sessionStorage.getItem("sd-sessao-recarga") || 0);
    if (Date.now() - ultima < 10000) return;
    sessionStorage.setItem("sd-sessao-recarga", String(Date.now()));
  } catch (_) { return; }
  location.reload();
}

/* ---------- 10b. CONFIGURAÇÕES DO SITE (configuracoes/site) ----------
   Qualquer pessoa lê (o cadastro precisa saber se confere CPF/CNPJ).
   Só o adm salva (regras do banco). Sem resposta do banco → usa o padrão SEGURO. */
let cacheConfigSite = null;
async function configSite(forcar = false) {
  if (!configurado) return { ...CONFIG_SITE_PADRAO };
  if (!forcar && cacheConfigSite) return cacheConfigSite;
  try {
    const s = await getDoc(doc(db, COLECAO.configuracoes, "site"));
    cacheConfigSite = { ...CONFIG_SITE_PADRAO, ...(s.exists() ? s.data() : {}) };
  } catch (_) {
    return { ...CONFIG_SITE_PADRAO };
  }
  return cacheConfigSite;
}
// v0.9.7: comando do site = ação crítica → senha confirmada há pouco + registro do adm no MESMO envio
async function salvarConfigSite(campos) {
  await pronto;
  if (!auth || !auth.currentUser) throw erro("SEM_LOGIN");
  const R = await import("./registro-adm.js");
  await R.papel();
  R.exigir("comandos");
  const nomes = Object.entries(campos).map(([c, v]) => `${c}: ${v ? "ligado" : "desligado"}`).join(", ");
  await R.exigirSenhaRecente("Mudar um comando do site todo");
  const lote = writeBatch(db);
  const registro = R.registrar(lote, { acao: "comando", alvoTipo: "comando", alvoId: "site", alvoNome: "Comandos do site", detalhe: nomes });
  lote.set(doc(db, COLECAO.configuracoes, "site"), { ...campos, atualizadoEm: serverTimestamp(), registroAdm: registro }, { merge: true });
  await lote.commit();
  cacheConfigSite = null;
}

/* ---------- 10c. AVISO "CONFIRME SEU E-MAIL" (todas as páginas) ----------
   PADRÃO (13/11/2026): o perfil e a reserva do CPF/CNPJ só são criados DEPOIS
   de confirmar o e-mail (cadastro em 2 passos). Contas antigas sem confirmação
   continuam vendo este aviso. Busca, pedidos, orçamentos e avaliações (Ciclos 3
   e 4) também exigem e-mail confirmado (regras do banco: emailConfirmado()). */
async function avisoEmailGlobal() {
  const u = await pronto;
  if (!u || u.emailVerified) return;
  if (document.getElementById("aviso-verificacao")) return;   // página de login já tem o aviso dela
  const main = document.querySelector("main");
  if (!main || document.getElementById("sd-aviso-email")) return;
  const caixa = document.createElement("div");
  caixa.id = "sd-aviso-email";
  caixa.className = "mensagem atencao";
  caixa.setAttribute("role", "status");
  caixa.textContent = `Confirme seu e-mail (${u.email}) para concluir o cadastro e usar a S.D. Confira também o spam. `;
  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = "btn";
  botao.textContent = "Reenviar e-mail";
  botao.addEventListener("click", async () => {
    botao.disabled = true;
    try { await sendEmailVerification(u); botao.textContent = "Enviado"; }
    catch (e) { botao.textContent = mensagemErro(e); }
    setTimeout(() => { botao.disabled = false; botao.textContent = "Reenviar e-mail"; }, 60000);
  });
  caixa.append(botao);
  main.prepend(caixa);
}

/* ---------- 10d. ACEITE DOS TERMOS (todas as páginas, v0.9.3) ----------
   Conta logada que ainda não aceitou a versão ATUAL (configuracoes/config.js → legal.versao)
   vê um pop-up: abre os 2 documentos em outra aba, marca "Li e aceito" e confirma.
   Grava usuarios/{uid}.aceite = { versao, em: hora do servidor } (regras: áreas 02 e 20).
   Não dá para fechar sem aceitar (só "Sair da conta"). Não aparece nas páginas dos
   próprios documentos (data-pagina="politicas"), para a pessoa conseguir ler. */
async function registrarAceite() {
  await pronto;
  const u = auth && auth.currentUser;
  if (!u) throw erro("SEM_LOGIN");
  const versao = versaoTermos();
  await updateDoc(doc(db, COLECAO.usuarios, u.uid), { aceite: { versao, em: serverTimestamp() }, atualizadoEm: serverTimestamp() });
  cacheDados.promessa = null;
  return versao;
}

function avisoTermosGlobal(dados) {
  const versao = versaoTermos();
  const corpo = document.body;
  if (!versao || !dados || !corpo || corpo.dataset.pagina === "politicas") return;
  if (dados.aceite && dados.aceite.versao === versao) return;        // já aceitou esta versão
  if (document.getElementById("sd-aceite-termos") || typeof HTMLDialogElement !== "function") return;
  const SD = window.SD;
  const url = (pagina) => (SD ? SD.urlPagina(pagina) : "#");
  const novo = (tag, atributos = {}, filhos = []) => {
    const e = document.createElement(tag);
    Object.entries(atributos).forEach(([k, v]) => e.setAttribute(k, v));
    [].concat(filhos).forEach((f) => e.append(f));
    return e;
  };
  const link = (pagina, texto) => novo("a", { class: "link", href: url(pagina), target: "_blank", rel: "noopener" }, [texto]);
  const dataBr = versao.split("-").reverse().join("/");
  const jaAceitou = !!(dados.aceite && dados.aceite.versao);          // tinha aceitado uma versão antiga

  const caixa = novo("input", { type: "checkbox", id: "sd-aceite-caixa" });
  const msg = novo("div", { class: "mensagem", role: "alert" });
  const confirmar = novo("button", { type: "button", class: "btn" }, ["Confirmar e continuar"]);
  const sairConta = novo("a", { class: "btn", href: url("sair") }, ["Sair da conta"]);
  const janela = novo("dialog", { class: "modal modal-largo", id: "sd-aceite-termos", "aria-labelledby": "sd-aceite-titulo", "aria-describedby": "sd-aceite-texto" }, [
    novo("h2", { id: "sd-aceite-titulo" }, [jaAceitou ? "Atualizamos os Termos de Uso e a Política de Privacidade" : "Termos de Uso e Política de Privacidade"]),
    novo("p", { id: "sd-aceite-texto" }, [
      "Para continuar usando a S.D, leia os ", link("termos", "Termos de Uso"), " e a ", link("privacidade", "Política de Privacidade"),
      ` (versão de ${dataBr}). Os links abrem em outra aba.`
    ]),
    novo("div", { class: "aceite-termos-check" }, [
      caixa,
      novo("label", { for: "sd-aceite-caixa" }, ["Li e aceito os Termos de Uso, li a Política de Privacidade e declaro ter 18 anos ou mais."])
    ]),
    msg,
    novo("div", { class: "modal-acoes" }, [sairConta, confirmar])
  ]);

  janela.addEventListener("cancel", (e) => e.preventDefault());       // Esc não fecha sem aceitar
  caixa.addEventListener("change", () => { msg.className = "mensagem"; msg.textContent = ""; });
  confirmar.addEventListener("click", async () => {
    if (!caixa.checked) {
      msg.className = "mensagem atencao";
      msg.textContent = "Marque a caixa para confirmar que leu e aceita os Termos de Uso.";
      caixa.focus();
      return;
    }
    confirmar.disabled = true;
    confirmar.setAttribute("aria-busy", "true");
    try {
      await registrarAceite();
      janela.close();
      janela.remove();
    } catch (e) {
      msg.className = "mensagem erro";
      msg.textContent = mensagemErro(e);
      confirmar.disabled = false;
      confirmar.removeAttribute("aria-busy");
    }
  });

  corpo.append(janela);
  janela.showModal();
  caixa.focus();
}

/* ---------- 10e. ÚLTIMO ACESSO (v0.9.4) ----------
   Grava usuarios/{uid}.ultimoAcesso = hora do servidor ao ENTRAR e, com a sessão
   já aberta, no máximo 1 vez a cada MINUTOS_ULTIMO_ACESSO (sem leitura extra: usa o
   perfil que a página já leu). Só a própria conta grava (regras: área 02).
   O adm vê na aba "Usuários". Não guarda IP, aparelho nem páginas visitadas. */
let acessoGravado = false;
async function registrarAcesso(dados, forcar = false) {
  const u = auth && auth.currentUser;
  if (!u || !dados || acessoGravado) return;
  const ultimo = dados.ultimoAcesso && typeof dados.ultimoAcesso.toMillis === "function" ? dados.ultimoAcesso.toMillis() : 0;
  if (!forcar && Date.now() - ultimo < MINUTOS_ULTIMO_ACESSO * 60 * 1000) return;
  acessoGravado = true;                                  // 1 vez por página aberta
  try { await updateDoc(doc(db, COLECAO.usuarios, u.uid), { ultimoAcesso: serverTimestamp() }); }
  catch (e) { console.warn("[S.D] Último acesso não gravado:", e.code || e); }
}

/* ---------- 10f. SESSÕES E LIMITES POR DIA (v0.9.7) ----------
   - "Sair dos outros aparelhos": grava sessoesDesde = hora do login DESTE aparelho. As regras
     do banco recusam tudo de quem entrou antes disso (área 01 → bloqueada()). Trocar a senha
     também derruba os outros aparelhos (padrão do Firebase).
   - Adm e Master: a senha tem de ser digitada de novo a cada DIAS_SESSAO_ADM dias (regras: sessaoAdmOk()).
   - Cotas: fotos, contatos, denúncias e avaliações novas vão JUNTO com cotas/{uid} (+1) no mesmo envio. */
async function horaDoLogin() {
  const u = auth && auth.currentUser;
  if (!u) return 0;
  try { return Date.parse((await u.getIdTokenResult()).authTime) || 0; } catch (_) { return 0; }
}
const msDe = (t) => (t && typeof t.toMillis === "function" ? t.toMillis() : 0);
// true = a sessão desta tela não vale mais (já saiu e mandou para o login com o aviso)
async function sessaoVencida(dados) {
  const login = await horaDoLogin();
  if (!login) return false;                                  // sem resposta do login: não mexe
  let motivo = "";
  if (msDe(dados.sessoesDesde) > login) motivo = "sessao";
  else if (dados.tipo === "adm" && Date.now() - login > DIAS_SESSAO_ADM * 24 * 60 * 60 * 1000) motivo = "sessao-adm";
  if (!motivo) return false;
  await sair();
  const pagina = window.SD ? window.SD.urlPagina("login") : "../login-cadastro/index.html";
  if (new URLSearchParams(location.search).get("conta") !== motivo) location.replace(pagina + "?conta=" + motivo);
  return true;
}
async function sairDosOutrosAparelhos() {
  await pronto;
  const u = auth && auth.currentUser;
  if (!u) throw erro("SEM_LOGIN");
  const login = await horaDoLogin();
  if (!login) throw erro("SEM_LOGIN");
  // Exatamente a hora do login deste aparelho (as regras conferem): este continua, os outros saem
  await updateDoc(doc(db, COLECAO.usuarios, u.uid), { sessoesDesde: Timestamp.fromMillis(Math.floor(login / 1000) * 1000) });
  cacheDados.promessa = null;
}
// Cotas: põe no lote a soma +1. "virou" = tenta a outra hipótese de dia (perto da meia-noite UTC o relógio
// do aparelho pode estar alguns minutos diferente do servidor).
const diaUtc = (ms) => new Date(ms).toISOString().slice(0, 10);
async function cotaNoLote(lote, campo, virou = false) {
  const u = auth && auth.currentUser;
  if (!u) throw erro("SEM_LOGIN");
  if (!COTAS[campo]) throw erro("permission-denied");
  const s = await getDoc(doc(db, COLECAO.cotas, u.uid)).catch(() => null);
  const atual = s && s.exists() ? s.data() : null;
  let hoje = !!(atual && msDe(atual.dia) && diaUtc(msDe(atual.dia)) === diaUtc(Date.now()));
  if (virou) hoje = !hoje;
  const valor = (hoje ? Number(atual[campo] || 0) : 0) + 1;
  if (valor > COTAS[campo]) throw erro("COTA_EXCEDIDA");
  const dados = { dia: serverTimestamp() };
  Object.keys(COTAS).forEach((c) => { dados[c] = hoje ? Math.max(0, Math.round(Number(atual[c] || 0))) : 0; });
  dados[campo] = valor;
  lote.set(doc(db, COLECAO.cotas, u.uid), dados);
}
const pertoDaVirada = () => { const d = new Date(); const min = d.getUTCHours() * 60 + d.getUTCMinutes(); return min < 15 || min > 1425; };
// montar(lote) põe as gravações; a cota entra junto. Perto da meia-noite UTC tenta 1 vez com o outro dia.
async function comCota(campo, montar) {
  for (const virou of [false, true]) {
    const lote = writeBatch(db);
    await montar(lote);
    await cotaNoLote(lote, campo, virou);
    try { await lote.commit(); return; }
    catch (e) { if (virou || !e || e.code !== "permission-denied" || !pertoDaVirada()) throw e; }
  }
}

/* ---------- 11. BOTÕES LIGA/DESLIGA → BANCO ----------
   configuracoes/interruptores.js avisa cada troca com o evento "sd:interruptor". */
document.addEventListener("sd:interruptor", async (ev) => {
  const { id, ligado } = ev.detail || {};
  if (!configurado || !id || INTERRUPTORES_SO_ADM.includes(id) || id === "tema-escuro") return;
  await pronto;
  if (!auth.currentUser) return;
  if (INTERRUPTORES_DO_SITE[id]) {                   // botão do site todo (só o adm consegue salvar)
    try {
      await salvarConfigSite({ [INTERRUPTORES_DO_SITE[id]]: !!ligado });
      document.dispatchEvent(new CustomEvent("sd:interruptor-salvo", { detail: { id, ligado: !!ligado } }));   // v0.8.5: a tela confirma "salvo"
    }
    catch (e) { console.warn("[S.D] Não foi possível salvar", id, e.code || e); document.dispatchEvent(new CustomEvent("sd:interruptor-erro", { detail: { id, erro: mensagemErro(e) } })); }
    return;
  }
  try {
    await updateDoc(doc(db, COLECAO.usuarios, auth.currentUser.uid), { [`interruptores.${id}`]: !!ligado, atualizadoEm: serverTimestamp() });
    cacheDados.promessa = null;
    // Prestador: Localização / Mostrar contatos mudam o cartão público na hora
    if (["localizacao", "mostrar-contatos"].includes(id)) publicarVitrine({});
  }
  catch (e) { console.warn("[S.D] Não foi possível salvar o botão", id, e.code || e); }
});

/* ---------- 12. EXPORTA PARA AS TELAS ---------- */
window.SDFirebase = Object.freeze({
  ativo: configurado,
  pronto,                          // Promessa: resolve quando o login foi conferido
  mensagemErro,                    // erro → texto para a pessoa
  entrar, cadastrar, concluirCadastro, estadoCadastro, sair, reenviarVerificacao, emailConfirmado,
  configSite, salvarConfigSite,    // configurações do site (ex.: conferir CPF/CNPJ)
  meusDados, atualizarCampos, trocarSenha, trocarEmail, excluirConta,
  atualizarLocal,                  // endereço → ponto no mapa (salvo no perfil)
  publicarVitrine, listarPrestadores, lerVitrine,   // cartão público do prestador
  solicitarLinkSenha, validarLinkSenha, redefinirSenha,
  sairDosOutrosAparelhos,          // v0.9.7: encerra as sessões dos outros aparelhos
  ator, podeComo, TIPOS_EQUIPE,    // v0.9.7: funcionários agem em nome da empresa
  // v0.9.7: depois de aceitar um convite, a tela passa a mostrar a conta (sem esperar recarregar)
  gravarSessaoTela: async () => { const d = await meusDados(true); if (d) sessaoTela.gravar({ uid: d.uid, tipo: d.tipo, nome: nomeCurto(d) }, true); },
  COTAS, DIAS_SESSAO_ADM,          // v0.9.7: limites por dia e sessão do adm
  emailAtual: () => (auth && auth.currentUser ? auth.currentUser.email : "")
});
document.dispatchEvent(new CustomEvent("sd:firebase-pronto"));

// Para os módulos do Ciclo 3 (firebase/fotos.js e firebase/pedidos.js): mesma conexão
export { db, auth, pronto, meusDados, publicarVitrine, mensagemErro, erro, nomeCurto, COLECAO, comCota, COTAS,
         ator, podeComo, TIPOS_EQUIPE, CHAVE_CONVITE, versaoTermos };

if (configurado) {
  tratarLinkDoEmail();
  sincronizarSessao();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", avisoEmailGlobal);
  else avisoEmailGlobal();
  // Ciclo 3: fotos + contatos/orçamentos/avisos (carregados depois, sem atrasar a página)
  import("./fotos.js").catch((e) => console.warn("[S.D] fotos.js:", e));
  import("./pedidos.js").catch((e) => console.warn("[S.D] pedidos.js:", e));
  // v0.8.2: divulgações da Home do prestador (página inicial) e aba "Divulgações" do adm (v0.8.3)
  const corpo = document.body;
  if (corpo && corpo.dataset.logado === "sim" && (corpo.dataset.pagina === "inicio" || corpo.dataset.recurso === "perfil-adm")) {
    import("./divulgacoes.js").catch((e) => console.warn("[S.D] divulgacoes.js:", e));
  }
  // v0.9.4: aba "Usuários" do adm (lista de contas, suspender, selo, destaque, liberar acesso)
  // v0.9.7: hierarquia, permissões e registro do adm (abas filtradas pelas permissões + aba Segurança)
  if (corpo && corpo.dataset.logado === "sim" && corpo.dataset.recurso === "perfil-adm") {
    import("./registro-adm.js").catch((e) => console.warn("[S.D] registro-adm.js:", e));
    import("./usuarios-adm.js").catch((e) => console.warn("[S.D] usuarios-adm.js:", e));
  }
  // v0.9.7: funcionários (perfis de prestador e empresa, página do convite e perfil do funcionário) e avisos no celular
  const PAGINAS_EQUIPE = ["perfil-prestador", "perfil-cliente-cnpj", "convite", "perfil-equipe"];
  if (corpo && PAGINAS_EQUIPE.includes(corpo.dataset.recurso)) import("./equipe.js").catch((e) => console.warn("[S.D] equipe.js:", e));
  const PAGINAS_PUSH = ["perfil-prestador", "perfil-cliente-cpf", "perfil-cliente-cnpj", "perfil-equipe"];
  if (corpo && corpo.dataset.logado === "sim" && PAGINAS_PUSH.includes(corpo.dataset.recurso)) import("./push.js").catch((e) => console.warn("[S.D] push.js:", e));
  // v0.9.1: avaliações — página Avaliações e perfis (média, recentes e "Sua avaliação") · v0.9.2: busca (filtro por avaliação)
  const PAGINAS_AVALIACOES = ["avaliacoes", "perfil-cliente-cpf", "perfil-cliente-cnpj", "perfil-prestador", "clientes", "perfil-equipe"];
  if (corpo && corpo.dataset.logado === "sim" && PAGINAS_AVALIACOES.includes(corpo.dataset.recurso)) {
    import("./avaliacoes.js").catch((e) => console.warn("[S.D] avaliacoes.js:", e));
  }
}
