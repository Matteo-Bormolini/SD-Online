/* =====================================================================
   S.D — FUNCIONÁRIOS DAS EMPRESAS (firebase/equipe.js) · v0.9.7
   Conta CNPJ (prestador ou empresa cliente) convida funcionários. Cada funcionário tem
   LOGIN PRÓPRIO (e-mail e senha, sem CPF) ligado à conta da empresa e só faz o que o
   dono liberar. Quem confere é o BANCO (firebase/firestore.rules, áreas 01c, 20, 26 e 27).

   Banco:
     convites/{código}                      convite de 7 dias (o dono cria com a senha confirmada há pouco)
     equipes/{empresaUid}_{funcionarioUid}  convite aceito: permissões e ativo (o dono muda e remove)
     usuarios/{funcionarioUid}              tipo "equipe-prestador" ou "equipe-cnpj" + empresaUid

   Permissões (o dono escolhe por pessoa) ← MUDE AQUI junto com as regras (área 01c):
     contatos   → prestador: ver, responder e orçar · empresa cliente: pedir contato e acompanhar
     avaliacoes → só prestador: ver e responder as avaliações
   Sempre só do dono: equipe, perfil, dados do CNPJ, confirmar serviço, avaliar e excluir a conta.

   Fluxo do convite: dono convida (e-mail + permissões) → envia o link (WhatsApp ou e-mail dele)
   → funcionário abre o link, cria o acesso com o MESMO e-mail e confirma o e-mail → "Entrar na equipe".
   ===================================================================== */
import { db, auth, pronto, meusDados, mensagemErro, COLECAO, comCota, erro, versaoTermos, CHAVE_CONVITE } from "./firebase.js";
import {
  doc, getDoc, getDocs, updateDoc, deleteDoc, writeBatch, collection, query, where, limit, serverTimestamp, Timestamp
} from "https://www.gstatic.com/firebasejs/12.14.0/firebase-firestore-lite.js";
import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword, sendEmailVerification, signOut
} from "https://www.gstatic.com/firebasejs/12.14.0/firebase-auth.js";
import { exigirSenhaRecente } from "./senha-recente.js";

/* ---------- 1. CONFIGURAÇÃO ← MUDE AQUI ---------- */
export const LIMITES = {
  maxEquipe: 10,          // funcionários + convites abertos por conta (a tela confere; o banco limita 10 convites por dia)
  diasConvite: 7,         // igual às regras (área 27)
  nome: 120
};
export const PERMISSOES_EQUIPE = {
  contatos: {
    nome: "Contatos e orçamentos",
    prestador: "Ver, responder e orçar os contatos dos clientes",
    "cliente-cnpj": "Pedir contato a prestadores e acompanhar os orçamentos"
  },
  avaliacoes: {
    nome: "Responder avaliações",
    prestador: "Ver e responder as avaliações da empresa",
    "cliente-cnpj": null                                 // empresa cliente: não existe
  }
};
export const permissoesDoTipo = (tipo) => (tipo === "prestador" ? ["contatos", "avaliacoes"] : ["contatos"]);
const DIA = 24 * 60 * 60 * 1000;
const EMAIL_OK = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;
const corta = (v, n) => String(v == null ? "" : v).trim().slice(0, n);

function codigoAleatorio(n = 24) {
  const letras = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const v = new Uint32Array(n);
  crypto.getRandomValues(v);
  return Array.from(v, (x) => letras[x % letras.length]).join("");
}
const linkDoConvite = (codigo) => {
  const SD = window.SD;
  const base = SD && SD.urlPagina ? SD.urlPagina("convite") : "../convite/index.html";
  return new URL(`${base}?c=${encodeURIComponent(codigo)}`, location.href).href;
};
// Nome e região que o prestador vê nos pedidos feitos pelo funcionário (os mesmos do dono)
const nomeEmpresa = (eu) => corta(eu.nomeFantasia || eu.razaoSocial || "Empresa", 150);
const regiaoEmpresa = (eu) => corta([eu.bairro, eu.cidade && eu.uf ? `${eu.cidade}/${eu.uf}` : eu.cidade].filter(Boolean).join(", "), 120);
// Só as permissões do tipo da empresa, só true/false
function limparPermissoes(tipo, p) {
  const r = {};
  permissoesDoTipo(tipo).forEach((k) => { r[k] = !!(p && p[k]); });
  return r;
}

/* ---------- 2. DONO DA CONTA (prestador ou empresa cliente) ---------- */
async function dono() {
  await pronto;
  const eu = await meusDados();
  if (!eu || !["prestador", "cliente-cnpj"].includes(eu.tipo)) throw erro("permission-denied");
  return eu;
}
// Funcionários e convites abertos (vencidos são apagados aqui)
export async function minhaEquipe() {
  const eu = await dono();
  const [m, c] = await Promise.all([
    getDocs(query(collection(db, COLECAO.equipes), where("empresaUid", "==", eu.uid), limit(50))),
    getDocs(query(collection(db, COLECAO.convites), where("empresaUid", "==", eu.uid), limit(50)))
  ]);
  const agora = Date.now();
  const convites = [];
  c.docs.forEach((d) => {
    const v = d.data();
    if (v.apagarEm && v.apagarEm.toMillis() < agora) { deleteDoc(d.ref).catch(() => null); return; }
    convites.push({ codigo: d.id, link: linkDoConvite(d.id), ...v });
  });
  return { tipo: eu.tipo, membros: m.docs.map((d) => ({ id: d.id, ...d.data() })), convites };
}

// Convida: devolve { codigo, link } para o dono enviar (o site não manda e-mail)
export async function convidar(email, permissoes) {
  const eu = await dono();
  const destino = corta(email, 254).toLowerCase();
  if (!EMAIL_OK.test(destino)) throw erro("auth/invalid-email");
  if (destino === String(eu.email || "").toLowerCase()) throw Object.assign(new Error("Use o e-mail do funcionário (não o seu)."), { code: "EMAIL_DO_DONO" });
  const p = limparPermissoes(eu.tipo, permissoes);
  if (!Object.values(p).some(Boolean)) throw Object.assign(new Error("Marque pelo menos uma permissão."), { code: "SEM_PERMISSAO_MARCADA" });
  const atual = await minhaEquipe();
  if (atual.membros.length + atual.convites.length >= LIMITES.maxEquipe) throw erro("EQUIPE_CHEIA");
  if (atual.convites.some((c) => c.email === destino)) throw Object.assign(new Error("Já existe um convite aberto para este e-mail. Copie o link dele ou cancele."), { code: "CONVITE_REPETIDO" });
  await exigirSenhaRecente("Convidar um funcionário");
  const codigo = codigoAleatorio();
  const dados = {
    empresaUid: eu.uid, empresaTipo: eu.tipo, empresaNome: nomeEmpresa(eu), email: destino, permissoes: p,
    criadoEm: serverTimestamp(), apagarEm: Timestamp.fromMillis(Date.now() + LIMITES.diasConvite * DIA)
  };
  const regiao = regiaoEmpresa(eu);
  if (regiao) dados.empresaRegiao = regiao;
  // Convite + limite do dia (cotas) no MESMO envio (regras 27 e 06)
  await comCota("convites", (lote) => lote.set(doc(db, COLECAO.convites, codigo), dados));
  return { codigo, link: linkDoConvite(codigo) };
}
export async function cancelarConvite(codigo) {
  await dono();
  await deleteDoc(doc(db, COLECAO.convites, codigo));
}
// Muda permissões ou pausa/reativa (pede a senha de novo)
export async function salvarMembro(membro, { permissoes, ativo }) {
  const eu = await dono();
  await exigirSenhaRecente(ativo === false ? "Pausar o acesso de um funcionário" : "Mudar o acesso de um funcionário");
  await updateDoc(doc(db, COLECAO.equipes, membro.id), {
    permissoes: limparPermissoes(eu.tipo, permissoes), ativo: ativo !== false, atualizadoEm: serverTimestamp()
  });
}
// Remover é imediato (proteção: tirar o acesso não pede senha)
export async function removerMembro(membro) {
  await dono();
  await deleteDoc(doc(db, COLECAO.equipes, membro.id));
}

/* ---------- 3. FUNCIONÁRIO: ABRIR, CRIAR O ACESSO E ACEITAR ---------- */
export async function lerConvite(codigo) {
  if (!/^[A-Za-z0-9]{20,40}$/.test(String(codigo || ""))) throw erro("CONVITE_INVALIDO");
  const s = await getDoc(doc(db, COLECAO.convites, codigo)).catch(() => null);
  if (!s || !s.exists()) throw erro("CONVITE_INVALIDO");
  const c = s.data();
  if (c.apagarEm && c.apagarEm.toMillis() < Date.now()) throw erro("CONVITE_VENCIDO");
  return { codigo, ...c };
}
const guardarConvite = (codigo) => { try { localStorage.setItem(CHAVE_CONVITE, codigo); } catch (_) { /* sem armazenamento */ } };
export const esquecerConvite = () => { try { localStorage.removeItem(CHAVE_CONVITE); } catch (_) { /* sem armazenamento */ } };
// v0.9.8: "Esqueci a senha" na página do convite guarda o código para o login oferecer "Voltar ao convite"
export const lembrarConvite = (codigo) => guardarConvite(codigo);

// Situação de quem abriu o convite: { logado, email, verificado, temPerfil }
export async function situacao() {
  const u = await pronto;
  const atual = auth.currentUser || u;
  if (!atual) return { logado: false };
  try { await atual.reload(); } catch (_) { /* sem internet */ }
  const perfil = await meusDados(true).catch(() => null);
  return { logado: true, email: String(atual.email || "").toLowerCase(), verificado: !!auth.currentUser.emailVerified, temPerfil: !!perfil };
}

// Cria o acesso com o e-mail do convite e manda o e-mail de confirmação
export async function criarAcesso(convite, { senha }) {
  guardarConvite(convite.codigo);
  try {
    const cred = await createUserWithEmailAndPassword(auth, convite.email, senha);
    try { await sendEmailVerification(cred.user); } catch (_) { /* a tela tem "Reenviar" */ }
  } catch (e) {
    if (e && e.code === "auth/email-already-in-use") {
      // Já criou antes e não terminou? Entra com a mesma senha; se tiver perfil completo, não serve para equipe.
      await entrar(convite, senha);
      if (await meusDados(true).catch(() => null)) { await signOut(auth); throw erro("JA_TEM_CONTA"); }
      return;
    }
    throw e;
  }
}
export async function entrar(convite, senha) {
  guardarConvite(convite.codigo);
  await signInWithEmailAndPassword(auth, convite.email, senha);
}
export async function reenviarConfirmacao() {
  if (auth.currentUser) await sendEmailVerification(auth.currentUser);
}

// Aceita: perfil do funcionário + equipe + convite apagado, no MESMO envio (regras 20, 26 e 27)
export async function aceitar(convite, nome) {
  await pronto;
  const u = auth.currentUser;
  if (!u) throw erro("SEM_LOGIN");
  await u.reload();
  if (!auth.currentUser.emailVerified) throw erro("EMAIL_NAO_CONFIRMADO");
  await auth.currentUser.getIdToken(true);                  // o banco passa a ver o e-mail confirmado
  const email = String(u.email || "").toLowerCase();
  if (email !== convite.email) throw erro("CONVITE_OUTRO_EMAIL");
  const limpo = corta(nome, LIMITES.nome);
  if (limpo.length < 2) throw Object.assign(new Error("Digite seu nome (pelo menos 2 letras)."), { code: "NOME_CURTO" });
  const versao = versaoTermos();
  if (!versao) throw erro("ACEITE_OBRIGATORIO");
  const lote = writeBatch(db);
  lote.set(doc(db, COLECAO.usuarios, u.uid), {
    tipo: convite.empresaTipo === "prestador" ? "equipe-prestador" : "equipe-cnpj",
    email, nome: limpo, empresaUid: convite.empresaUid,
    aceite: { versao, em: serverTimestamp() }, criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp()
  });
  const equipe = {
    empresaUid: convite.empresaUid, empresaTipo: convite.empresaTipo, empresaNome: convite.empresaNome,
    funcUid: u.uid, nome: limpo, email, permissoes: convite.permissoes, ativo: true, convite: convite.codigo,
    criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp()
  };
  if (convite.empresaRegiao !== undefined) equipe.empresaRegiao = convite.empresaRegiao;
  lote.set(doc(db, COLECAO.equipes, `${convite.empresaUid}_${u.uid}`), equipe);
  lote.delete(doc(db, COLECAO.convites, convite.codigo));
  await lote.commit();
  esquecerConvite();
  await meusDados(true);
}

/* ---------- 4. PARA AS TELAS ---------- */
window.SDEquipe = Object.freeze({
  LIMITES, PERMISSOES_EQUIPE, permissoesDoTipo,
  minhaEquipe, convidar, cancelarConvite, salvarMembro, removerMembro,
  lerConvite, situacao, criarAcesso, entrar, reenviarConfirmacao, aceitar, esquecerConvite, lembrarConvite,
  sair: () => signOut(auth), mensagemErro
});
document.dispatchEvent(new CustomEvent("sd:equipe-pronto"));
