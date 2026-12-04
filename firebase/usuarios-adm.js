/* =====================================================================
   S.D — USUÁRIOS DO ADM (firebase/usuarios-adm.js) · v0.9.4
   Funções da aba "Usuários" do Perfil do adm (tela: perfil-adm/usuarios-adm.js).
   Carregado por firebase/firebase.js SÓ no Perfil do adm.

   O que faz (tudo grátis, sem servidor):
     1. LISTAR: todas as contas (usuarios), cadastros esperando o e-mail
        (cadastrosPendentes) e CPF/CNPJ reservados sem conta (documentos).
     2. BOTÕES por conta: Conta ativa (suspender/reativar) · Verificado · Destaque.
        Prestador: a marca vai junto para o cartão público (vitrine) no MESMO envio.
     3. CRUD: ver (lista), editar dados básicos e excluir a conta inteira.
        Criar conta pelo adm: NÃO (cada pessoa cria a sua, com aceite e e-mail confirmado).
     4. LIBERAR ACESSO: link de nova senha, apagar cadastro pendente e liberar
        CPF/CNPJ que ficou reservado sem conta.

   Limites do plano grátis (Spark, sem Cloud Functions):
     - O LOGIN (Firebase Authentication) de outra pessoa não muda por aqui:
       suspender = as regras do banco barram tudo (área 01); excluir = apaga os
       dados e o login some na próxima vez que a pessoa tentar entrar.
     - Trocar e-mail/senha de outra pessoa ou confirmar o e-mail por ela: só com servidor (pago).
   Contas de ADM: só leitura aqui (Perfil Master = depois do MVP). As regras também barram.
   ===================================================================== */
import { db, auth, pronto, meusDados, mensagemErro, COLECAO } from "./firebase.js";
import {
  getDocs, getDoc, collection, query, where, doc, updateDoc, deleteDoc, writeBatch, serverTimestamp, deleteField
} from "https://www.gstatic.com/firebasejs/12.14.0/firebase-firestore-lite.js";
import { sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/12.14.0/firebase-auth.js";

/* ---------- 1. LIMITES ← MUDE AQUI (iguais às regras do banco, áreas 21–24) ---------- */
const LIMITES = {
  motivo: 200, nome: 120, razaoSocial: 150, nomeFantasia: 120, responsavelNome: 120, responsavelCargo: 60, sobre: 600,
  juntos: 10                      // "apagar" enviados ao mesmo tempo ao excluir uma conta
};
// Campos que o adm pode corrigir em cada tipo de conta (+ WhatsApp/telefone principal)
const CAMPOS_EDITAVEIS = {
  "cliente-cpf":  ["nome"],
  "cliente-cnpj": ["razaoSocial", "nomeFantasia", "responsavelNome", "responsavelCargo"],
  "prestador":    ["razaoSocial", "nomeFantasia", "responsavelNome", "responsavelCargo", "sobre"]
};
// Tipos de aviso do sino (iguais às regras, área 60): ao excluir uma conta, o adm apaga pelo id
const TIPOS_AVISO = ["novo-contato", "escolhido", "nao-escolhido", "cancelado", "prestado",
                     "nao-orcou", "encerrado", "concluido", "orcamento", "orcamento-alterado"];

/* ---------- 2. MENSAGENS ---------- */
const TEXTOS = {
  SO_ADM: "Só o administrador pode fazer isso.",
  ALVO_ADM: "Contas de administrador só mudam pelo console do Firebase (Perfil Master: depois do MVP).",
  ALVO_EU: "Esta é a sua conta: use a aba Perfil.",
  NAO_ENCONTRADA: "Conta não encontrada (pode já ter sido excluída). Clique em Atualizar lista.",
  SO_PRESTADOR: "Este botão é só para prestadores.",
  RESERVA_EM_USO: "Este CPF/CNPJ pertence a uma conta que existe. Para liberar, suspenda ou exclua a conta.",
  TELEFONE: "Telefone inválido: use DDD + número (10 ou 11 dígitos).",
  NOME_VAZIO: "O nome não pode ficar vazio.",
  "auth/user-not-found": "Este e-mail não tem login no Firebase (a conta pode ter sido apagada).",
  "auth/missing-email": "Esta conta não tem e-mail salvo."
};
const falha = (codigo) => Object.assign(new Error(TEXTOS[codigo] || codigo), { code: codigo });
const mensagem = (e) => TEXTOS[(e && e.code) || e] || mensagemErro(e);

/* ---------- 3. APOIO ---------- */
const ref = (colecao, id) => doc(db, colecao, id);
const texto = (v, max) => String(v == null ? "" : v).trim().slice(0, max);
const soDigitos = (v) => String(v || "").replace(/\D/g, "");

async function souAdm() {
  await pronto;
  const eu = await meusDados().catch(() => null);
  if (!eu || eu.tipo !== "adm") throw falha("SO_ADM");
  return eu;
}
// Conta de cliente ou prestador, lida de novo do banco (nunca a própria nem outro adm)
async function alvoEditavel(uid) {
  const eu = await souAdm();
  if (uid === eu.uid) throw falha("ALVO_EU");
  const s = await getDoc(ref(COLECAO.usuarios, uid));
  if (!s.exists()) throw falha("NAO_ENCONTRADA");
  const alvo = { uid, ...s.data() };
  if (alvo.tipo === "adm") throw falha("ALVO_ADM");
  return alvo;
}
async function existe(colecao, id) {
  try { return (await getDoc(ref(colecao, id))).exists(); } catch (_) { return false; }
}
// Apaga UM POR UM (10 de cada vez). Não usa envio em lote de propósito: cada "apagar" confere
// as regras de novo (o adm), e um lote grande passaria do limite de consultas das regras (20 por envio).
async function apagarUmAUm(refs) {
  for (let i = 0; i < refs.length; i += LIMITES.juntos) {
    await Promise.all(refs.slice(i, i + LIMITES.juntos).map((r) => deleteDoc(r)));
  }
}

/* ---------- 4. LISTAR (contas + pendentes + CPF/CNPJ sem conta) ----------
   Lê as 3 coleções de uma vez (1 leitura por documento). Só o adm consegue (regras 10, 20 e 30). */
async function listar() {
  await souAdm();
  const [us, pend, docs] = await Promise.all([
    getDocs(collection(db, COLECAO.usuarios)),
    getDocs(collection(db, COLECAO.pendentes)),
    getDocs(collection(db, COLECAO.documentos))
  ]);
  const usuarios = us.docs.map((d) => ({ uid: d.id, ...d.data() }));
  const porUid = new Map(usuarios.map((u) => [u.uid, u]));
  // Cadastro esperando o e-mail: dados do passo 1 (a senha NUNCA é guardada)
  const pendentes = pend.docs
    .filter((d) => !porUid.has(d.id))
    .map((d) => ({ uid: d.id, ...(d.data().dados || {}), criadoEm: d.data().criadoEm || null }));
  // Reserva sem conta: a conta do uid não existe (ou aponta para outro CPF/CNPJ)
  const reservas = docs.docs
    .map((d) => ({ chave: d.id, ...d.data() }))
    .filter((r) => { const u = porUid.get(r.uid); return !u || u.documentoChave !== r.chave; });
  return { usuarios, pendentes, reservas, eu: auth.currentUser ? auth.currentUser.uid : "" };
}

/* ---------- 5. BOTÕES POR CONTA ---------- */
// Suspender: a pessoa não lê nem grava nada (regras, área 01); prestador some da busca. CPF/CNPJ continua reservado.
async function suspender(uid, motivo) {
  const alvo = await alvoEditavel(uid);
  const lote = writeBatch(db);
  lote.update(ref(COLECAO.usuarios, uid), {
    suspenso: true, suspensoEm: serverTimestamp(), suspensoMotivo: texto(motivo, LIMITES.motivo), atualizadoEm: serverTimestamp()
  });
  if (alvo.tipo === "prestador" && await existe(COLECAO.vitrine, uid)) lote.update(ref(COLECAO.vitrine, uid), { suspenso: true });
  await lote.commit();
}
async function reativar(uid) {
  const alvo = await alvoEditavel(uid);
  const lote = writeBatch(db);
  lote.update(ref(COLECAO.usuarios, uid), {
    suspenso: false, suspensoEm: deleteField(), suspensoMotivo: deleteField(), atualizadoEm: serverTimestamp()
  });
  if (alvo.tipo === "prestador" && await existe(COLECAO.vitrine, uid)) lote.update(ref(COLECAO.vitrine, uid), { suspenso: false });
  await lote.commit();
}
// Verificado / Destaque (só prestador): perfil + cartão público no mesmo envio
async function marcar(uid, campo, ligado) {
  if (!["verificado", "destaque"].includes(campo)) throw falha("permission-denied");
  const alvo = await alvoEditavel(uid);
  if (alvo.tipo !== "prestador") throw falha("SO_PRESTADOR");
  const lote = writeBatch(db);
  const noPerfil = campo === "destaque" ? { "interruptores.destaque": !!ligado } : { verificado: !!ligado };
  lote.update(ref(COLECAO.usuarios, uid), { ...noPerfil, atualizadoEm: serverTimestamp() });
  if (await existe(COLECAO.vitrine, uid)) lote.update(ref(COLECAO.vitrine, uid), { [campo]: !!ligado });
  await lote.commit();
}

/* ---------- 6. EDITAR (dados básicos) ----------
   campos = { nome | razaoSocial | nomeFantasia | responsavelNome | responsavelCargo | sobre, telefone }
   Só grava o que mudou. Prestador: o cartão da busca atualiza quando ele abrir o próprio perfil. */
async function editar(uid, campos) {
  const alvo = await alvoEditavel(uid);
  const limpo = {};
  (CAMPOS_EDITAVEIS[alvo.tipo] || []).forEach((c) => {
    if (!(c in campos)) return;
    const v = texto(campos[c], LIMITES[c]);
    if (["nome", "razaoSocial"].includes(c) && !v) throw falha("NOME_VAZIO");
    if (v !== (alvo[c] || "")) limpo[c] = v;
  });
  if ("telefone" in campos) {
    const n = soDigitos(campos.telefone);
    const lista = Array.isArray(alvo.telefones) ? alvo.telefones.map((t) => ({ numero: String(t.numero || ""), principal: !!t.principal })) : [];
    const atual = (lista.find((t) => t.principal) || {}).numero || "";
    if (n !== atual) {
      if (n.length < 10 || n.length > 11) throw falha("TELEFONE");
      const i = lista.findIndex((t) => t.principal);
      if (i >= 0) lista[i].numero = n; else lista.unshift({ numero: n, principal: true });
      limpo.telefones = lista.slice(0, 5);
    }
  }
  if (!Object.keys(limpo).length) return { mudou: false, campos: {} };
  await updateDoc(ref(COLECAO.usuarios, uid), { ...limpo, atualizadoEm: serverTimestamp() });
  return { mudou: true, campos: limpo };
}

/* ---------- 7. EXCLUIR A CONTA INTEIRA (LGPD: igual a "Excluir perfil" da própria pessoa) ----------
   Apaga: contatos/orçamentos (como cliente e como prestador) e os avisos deles, fotos,
   avaliações (feitas ou recebidas), cartão público, reserva do CPF/CNPJ, cadastro pendente e o perfil.
   O LOGIN fica no Firebase Authentication: na próxima tentativa de entrar, o site apaga esse
   login e pede um cadastro novo (firebase.js → CADASTRO_INCOMPLETO). Para impedir um novo
   cadastro com o mesmo CPF/CNPJ, use SUSPENDER em vez de excluir. */
async function excluirConta(uid) {
  const alvo = await alvoEditavel(uid);
  const refs = [];
  const conta = { contatos: 0, fotos: 0, avaliacoes: 0 };

  // 7.1 Contatos/orçamentos + avisos de cada um (o adm apaga pelo id, sem ler: regras área 60)
  for (const campo of ["clienteUid", "prestadorUid"]) {
    const r = await getDocs(query(collection(db, COLECAO.orcamentos), where(campo, "==", uid)));
    r.docs.forEach((d) => {
      refs.push(d.ref);
      TIPOS_AVISO.forEach((t) => refs.push(ref(COLECAO.avisos, `${d.id}_${t}`)));
      conta.contatos += 1;
    });
  }
  // 7.2 Fotos da pessoa (trabalhos, local, pedidos e serviços finalizados)
  const fotos = await getDocs(query(collection(db, COLECAO.fotos), where("dono", "==", uid)));
  fotos.docs.forEach((d) => refs.push(d.ref));
  conta.fotos = fotos.size;
  // 7.3 Avaliações: cliente → as que fez (lista privada) · prestador → as que recebeu
  if (alvo.tipo === "prestador") {
    const av = await getDocs(query(collection(db, COLECAO.avaliacoes), where("prestadorUid", "==", uid)));
    av.docs.forEach((d) => refs.push(d.ref));
    conta.avaliacoes = av.size;
  } else {
    const feitas = await getDoc(ref(COLECAO.avaliacoesFeitas, uid)).catch(() => null);
    const ids = feitas && feitas.exists() ? Object.keys(feitas.data().itens || {}) : [];
    ids.forEach((id) => refs.push(ref(COLECAO.avaliacoes, id)));
    conta.avaliacoes = ids.length;
  }
  await apagarUmAUm(refs);

  // 7.4 Por último: lista privada de avaliações, cartão público, pendente, reserva e, no FIM, o perfil
  //     (se algo falhar no meio, o perfil continua na lista e é só clicar em Excluir de novo)
  await apagarUmAUm([ref(COLECAO.avaliacoesFeitas, uid), ref(COLECAO.vitrine, uid), ref(COLECAO.pendentes, uid)]);
  if (alvo.documentoChave) {
    const reserva = await getDoc(ref(COLECAO.documentos, alvo.documentoChave)).catch(() => null);
    if (reserva && reserva.exists() && reserva.data().uid === uid) await deleteDoc(reserva.ref);   // só se a reserva for DESTA conta
  }
  await deleteDoc(ref(COLECAO.usuarios, uid));
  return conta;
}

/* ---------- 8. LIBERAR ACESSO ---------- */
// Link de nova senha para o e-mail da conta (a pessoa cria a senha sozinha; o adm nunca vê)
async function enviarLinkSenha(email) {
  await souAdm();
  const e = String(email || "").trim().toLowerCase();
  if (!e) throw falha("auth/missing-email");
  await sendPasswordResetEmail(auth, e);
}
// Cadastro que nunca confirmou o e-mail: apagar libera o e-mail para cadastrar de novo
async function apagarPendente(uid) {
  await souAdm();
  await deleteDoc(ref(COLECAO.pendentes, uid));
}
// CPF/CNPJ reservado SEM conta (cadastro que parou no meio, conta apagada pelo console…)
async function liberarReserva(chave) {
  await souAdm();
  const s = await getDoc(ref(COLECAO.documentos, chave));
  if (!s.exists()) return;                                       // já estava livre
  const dono = await getDoc(ref(COLECAO.usuarios, s.data().uid)).catch(() => null);
  if (dono && dono.exists() && dono.data().documentoChave === chave) throw falha("RESERVA_EM_USO");
  await deleteDoc(s.ref);
}

/* ---------- 9. PARA A TELA ---------- */
window.SDUsuariosAdm = Object.freeze({
  LIMITES, CAMPOS_EDITAVEIS, mensagem,
  listar, suspender, reativar, marcar, editar, excluirConta,
  enviarLinkSenha, apagarPendente, liberarReserva
});
document.dispatchEvent(new CustomEvent("sd:usuarios-adm-pronto"));
