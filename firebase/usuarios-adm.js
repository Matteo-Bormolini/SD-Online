/* =====================================================================
   S.D — USUÁRIOS DO ADM (firebase/usuarios-adm.js) · v0.9.4 · v0.9.7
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
     5. v0.9.7: ENCERRAR SESSÕES da conta (derruba o login em todos os aparelhos) e
        CONFERIR O CNPJ na Receita antes de dar o selo Verificado.

   v0.9.7 · SEGURANÇA (as regras do banco conferem tudo isto):
     - Cada ação precisa da PERMISSÃO certa (dada pelo Master): contas · excluir.
     - Cada mudança leva um REGISTRO (firebase/registro-adm.js) no MESMO envio.
     - EXCLUIR: só conta SUSPENSA, com motivo, digitando EXCLUIR e com a senha confirmada.
     - Contas de adm e a do Master: nunca por aqui (adms: aba Segurança → Equipe, só o Master).

   Limites do plano grátis (Spark, sem Cloud Functions):
     - O LOGIN (Firebase Authentication) de outra pessoa não muda por aqui:
       suspender = as regras do banco barram tudo (área 01); excluir = apaga os
       dados e o login some na próxima vez que a pessoa tentar entrar.
     - Trocar e-mail/senha de outra pessoa ou confirmar o e-mail por ela: só com servidor (pago).
   ===================================================================== */
import { db, auth, pronto, mensagemErro, COLECAO } from "./firebase.js";
import {
  getDocs, getDoc, collection, query, where, doc, deleteDoc, writeBatch, serverTimestamp, deleteField
} from "https://www.gstatic.com/firebasejs/12.14.0/firebase-firestore-lite.js";
import { sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/12.14.0/firebase-auth.js";
import { papel, exigir, registrar, registrarSozinho, exigirSenhaRecente } from "./registro-adm.js";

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
// Palavra que o adm digita para confirmar a exclusão ← MUDE AQUI
const PALAVRA_EXCLUIR = "EXCLUIR";

/* ---------- 2. MENSAGENS ---------- */
const TEXTOS = {
  SO_ADM: "Só o administrador pode fazer isso.",
  ALVO_ADM: "Contas de administrador mudam só pela aba Segurança → Equipe (só o Master).",
  ALVO_EU: "Esta é a sua conta: use a aba Perfil.",
  NAO_ENCONTRADA: "Conta não encontrada (pode já ter sido excluída). Clique em Atualizar lista.",
  SO_PRESTADOR: "Este botão é só para prestadores.",
  SO_CNPJ: "Só contas com CNPJ (prestador ou cliente CNPJ).",
  RESERVA_EM_USO: "Este CPF/CNPJ pertence a uma conta que existe. Para liberar, suspenda ou exclua a conta.",
  TELEFONE: "Telefone inválido: use DDD + número (10 ou 11 dígitos).",
  NOME_VAZIO: "O nome não pode ficar vazio.",
  NAO_SUSPENSA: "Proteção contra exclusão por engano: suspenda a conta antes de excluir.",
  PALAVRA: `Para confirmar, digite ${PALAVRA_EXCLUIR} em letras maiúsculas.`,
  MOTIVO: "Escreva o motivo (fica no registro de ações).",
  "auth/user-not-found": "Este e-mail não tem login no Firebase (a conta pode ter sido apagada).",
  "auth/missing-email": "Esta conta não tem e-mail salvo."
};
const falha = (codigo) => Object.assign(new Error(TEXTOS[codigo] || codigo), { code: codigo });
// Erro da própria tela (sem código) ou de permissão/cancelamento: mostra o texto; erro do Firebase: texto simples
const mensagem = (e) => TEXTOS[(e && e.code) || e]
  || (e && e.message && (!e.code || e.code === "SEM_PERMISSAO" || e.code === "CANCELADO") ? e.message : mensagemErro(e));

/* ---------- 3. APOIO ---------- */
const ref = (colecao, id) => doc(db, colecao, id);
const texto = (v, max) => String(v == null ? "" : v).trim().slice(0, max);
const soDigitos = (v) => String(v || "").replace(/\D/g, "");
const nomeDe = (u) => texto(u.nomeFantasia || u.razaoSocial || u.nome || u.responsavelNome || u.email || u.uid, 150);

// Adm com a permissão pedida (o banco confere de novo)
async function souAdm(permissao) {
  await pronto;
  const p = await papel();
  if (!p.adm) throw falha("SO_ADM");
  if (permissao) exigir(permissao);
  return p;
}
// Conta de cliente ou prestador, lida de novo do banco (nunca a própria nem outro adm)
async function alvoEditavel(uid, permissao = "contas") {
  const eu = await souAdm(permissao);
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
   Lê as 3 coleções (1 leitura por documento). Contas: quem tem contas, excluir, moderação ou indicadores.
   Pendentes e reservas: só com "contas" (se faltar a permissão, essas listas vêm vazias). */
async function listar() {
  const eu = await souAdm();
  if (!["contas", "excluir", "moderar", "indicadores"].some((p) => eu.master || eu.permissoes[p])) exigir("contas");
  const vazio = { docs: [] };
  const [us, pend, docs] = await Promise.all([
    getDocs(collection(db, COLECAO.usuarios)),
    getDocs(collection(db, COLECAO.pendentes)).catch(() => vazio),
    getDocs(collection(db, COLECAO.documentos)).catch(() => vazio)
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

/* ---------- 5. BOTÕES POR CONTA (sempre com registro no mesmo envio) ---------- */
// Suspender: a pessoa não lê nem grava nada (regras, área 01); prestador some da busca. CPF/CNPJ continua reservado.
async function suspender(uid, motivo) {
  const alvo = await alvoEditavel(uid);
  const lote = writeBatch(db);
  const id = registrar(lote, { acao: "suspender", alvoTipo: "conta", alvoId: uid, alvoNome: nomeDe(alvo), motivo: texto(motivo, LIMITES.motivo) });
  lote.update(ref(COLECAO.usuarios, uid), {
    suspenso: true, suspensoEm: serverTimestamp(), suspensoMotivo: texto(motivo, LIMITES.motivo), atualizadoEm: serverTimestamp(), registroAdm: id
  });
  if (alvo.tipo === "prestador" && await existe(COLECAO.vitrine, uid)) lote.update(ref(COLECAO.vitrine, uid), { suspenso: true });
  await lote.commit();
}
async function reativar(uid) {
  const alvo = await alvoEditavel(uid);
  const lote = writeBatch(db);
  const id = registrar(lote, { acao: "reativar", alvoTipo: "conta", alvoId: uid, alvoNome: nomeDe(alvo) });
  lote.update(ref(COLECAO.usuarios, uid), {
    suspenso: false, suspensoEm: deleteField(), suspensoMotivo: deleteField(), atualizadoEm: serverTimestamp(), registroAdm: id
  });
  if (alvo.tipo === "prestador" && await existe(COLECAO.vitrine, uid)) lote.update(ref(COLECAO.vitrine, uid), { suspenso: false });
  await lote.commit();
}
// Verificado / Destaque (só prestador): perfil + cartão público no mesmo envio · detalhe = o que foi conferido
async function marcar(uid, campo, ligado, detalhe = "") {
  if (!["verificado", "destaque"].includes(campo)) throw falha("permission-denied");
  const alvo = await alvoEditavel(uid);
  if (alvo.tipo !== "prestador") throw falha("SO_PRESTADOR");
  const lote = writeBatch(db);
  const id = registrar(lote, { acao: campo, alvoTipo: "conta", alvoId: uid, alvoNome: nomeDe(alvo), detalhe: `${ligado ? "Ligou" : "Desligou"}. ${detalhe}`.trim() });
  const noPerfil = campo === "destaque" ? { "interruptores.destaque": !!ligado } : { verificado: !!ligado };
  lote.update(ref(COLECAO.usuarios, uid), { ...noPerfil, atualizadoEm: serverTimestamp(), registroAdm: id });
  if (await existe(COLECAO.vitrine, uid)) lote.update(ref(COLECAO.vitrine, uid), { [campo]: !!ligado });
  await lote.commit();
}
// v0.9.7: encerra o login da pessoa em TODOS os aparelhos (ela entra de novo com a senha)
async function encerrarSessoes(uid, motivo = "") {
  const alvo = await alvoEditavel(uid);
  const lote = writeBatch(db);
  const id = registrar(lote, { acao: "encerrar-sessoes", alvoTipo: "conta", alvoId: uid, alvoNome: nomeDe(alvo), motivo: texto(motivo, LIMITES.motivo) });
  lote.update(ref(COLECAO.usuarios, uid), { sessoesDesde: serverTimestamp(), atualizadoEm: serverTimestamp(), registroAdm: id });
  await lote.commit();
}
// v0.9.7: confere o CNPJ AGORA na Receita (API pública, do navegador do adm) — base para o selo Verificado
async function conferirCnpj(uid) {
  const alvo = await alvoEditavel(uid);
  if (!["prestador", "cliente-cnpj"].includes(alvo.tipo) || !alvo.documento) throw falha("SO_CNPJ");
  if (!window.SDConsultaCnpj) throw new Error("A consulta do CNPJ não carregou. Recarregue a página.");
  const r = await window.SDConsultaCnpj.consultar(alvo.documento, alvo.razaoSocial || alvo.nomeFantasia || "");
  const resumo = [r.resultado, r.situacao, r.mei ? "MEI" : "", r.nomeReceita, r.fonte].filter(Boolean).join(" · ");
  try { await registrarSozinho({ acao: "conferir-cnpj", alvoTipo: "conta", alvoId: uid, alvoNome: nomeDe(alvo), detalhe: resumo }); } catch (_) { /* a consulta vale mesmo assim */ }
  return { ...r, razaoSocialConta: alvo.razaoSocial || "", nomeFantasiaConta: alvo.nomeFantasia || "" };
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
  const lote = writeBatch(db);
  // O registro guarda QUAIS campos mudaram (não os valores: menos dados pessoais repetidos)
  const id = registrar(lote, { acao: "editar", alvoTipo: "conta", alvoId: uid, alvoNome: nomeDe(alvo), detalhe: "Campos: " + Object.keys(limpo).join(", ") });
  lote.update(ref(COLECAO.usuarios, uid), { ...limpo, atualizadoEm: serverTimestamp(), registroAdm: id });
  await lote.commit();
  return { mudou: true, campos: limpo };
}

/* ---------- 7. EXCLUIR A CONTA INTEIRA (LGPD: igual a "Excluir perfil" da própria pessoa) ----------
   Proteção contra exclusão indevida (v0.9.7): permissão "excluir" + conta SUSPENSA + motivo +
   palavra EXCLUIR + senha confirmada. O registro "exclusao_<uid>" é criado ANTES de apagar.
   Apaga: contatos/orçamentos (como cliente e como prestador) e os avisos deles, fotos,
   avaliações (feitas ou recebidas), cartão público, limites por dia, reserva do CPF/CNPJ, cadastro pendente e o perfil.
   O LOGIN fica no Firebase Authentication: na próxima tentativa de entrar, o site apaga esse
   login e pede um cadastro novo (firebase.js → CADASTRO_INCOMPLETO). Para impedir um novo
   cadastro com o mesmo CPF/CNPJ, mantenha a conta SUSPENSA em vez de excluir. */
async function excluirConta(uid, { motivo = "", palavra = "" } = {}) {
  const alvo = await alvoEditavel(uid, "excluir");
  if (alvo.suspenso !== true) throw falha("NAO_SUSPENSA");
  if (String(palavra).trim() !== PALAVRA_EXCLUIR) throw falha("PALAVRA");
  if (texto(motivo, 300).length < 5) throw falha("MOTIVO");
  await exigirSenhaRecente("Excluir a conta de " + nomeDe(alvo));
  const nome = nomeDe(alvo);
  const conta = { contatos: 0, fotos: 0, avaliacoes: 0 };

  // 7.0 Registro da exclusão (as regras só deixam apagar depois dele). Já existe = tentativa anterior: segue.
  try { await registrarSozinho({ acao: "excluir-conta", alvoTipo: "conta", alvoId: uid, alvoNome: nome, motivo: texto(motivo, 300) }, "exclusao_" + uid); }
  catch (e) { if (!(e && e.code === "permission-denied" && await existe(COLECAO.registros, "exclusao_" + uid))) throw e; }

  const refs = [];
  // 7.1 Contatos/orçamentos + avisos de cada um (o adm apaga pelo id, sem ler: regras área 60)
  for (const campo of ["clienteUid", "prestadorUid"]) {
    const r = await getDocs(query(collection(db, COLECAO.orcamentos), where(campo, "==", uid)));
    r.docs.forEach((d) => {
      refs.push(ref(COLECAO.orcamentos, d.id));
      TIPOS_AVISO.forEach((t) => refs.push(ref(COLECAO.avisos, `${d.id}_${t}`)));
      conta.contatos += 1;
    });
  }
  // 7.2 Fotos da pessoa (trabalhos, local, pedidos e serviços finalizados)
  const fotos = await getDocs(query(collection(db, COLECAO.fotos), where("dono", "==", uid)));
  fotos.docs.forEach((d) => refs.push(d.ref));
  conta.fotos = fotos.size;
  // 7.3 Avaliações: prestador → as que recebeu (as regras conferem pela exclusão) ·
  //     cliente → as que fez (lista privada; cada uma leva o registro "avaliacao_<id>" no mesmo envio)
  if (alvo.tipo === "prestador") {
    const av = await getDocs(query(collection(db, COLECAO.avaliacoes), where("prestadorUid", "==", uid)));
    av.docs.forEach((d) => refs.push(d.ref));
    conta.avaliacoes = av.size;
    await apagarUmAUm(refs);
  } else {
    await apagarUmAUm(refs);
    const feitas = await getDoc(ref(COLECAO.avaliacoesFeitas, uid)).catch(() => null);
    const ids = feitas && feitas.exists() ? Object.keys(feitas.data().itens || {}) : [];
    for (const idAv of ids) {
      if (!(await existe(COLECAO.avaliacoes, idAv))) continue;
      const lote = writeBatch(db);
      registrar(lote, { acao: "apagar-avaliacao", alvoTipo: "avaliacao", alvoId: idAv, alvoNome: "Avaliação de " + nome, motivo: "Exclusão da conta" }, "avaliacao_" + idAv);
      lote.delete(ref(COLECAO.avaliacoes, idAv));
      await lote.commit();
      conta.avaliacoes += 1;
    }
  }

  // 7.4 Por último: lista privada de avaliações, cartão público, pendente, limites, reserva e, no FIM, o perfil
  //     (se algo falhar no meio, o perfil continua na lista e é só clicar em Excluir de novo)
  // v0.9.7: funcionários/convites da empresa, vínculo do funcionário, anti-spam e aparelhos com avisos
  const extras = [ref(COLECAO.tokensPush, uid)];
  if (alvo.empresaUid) extras.push(ref(COLECAO.equipes, `${alvo.empresaUid}_${uid}`));
  for (const [colecao, campo] of [[COLECAO.equipes, "empresaUid"], [COLECAO.convites, "empresaUid"], [COLECAO.contatosPar, "clienteUid"], [COLECAO.contatosPar, "prestadorUid"]]) {
    const r = await getDocs(query(collection(db, colecao), where(campo, "==", uid))).catch(() => null);
    if (r) r.docs.forEach((d) => extras.push(d.ref));
  }
  await Promise.all(extras.map((r) => deleteDoc(r).catch(() => null)));   // o que não existir mais é ignorado
  await apagarUmAUm([ref(COLECAO.avaliacoesFeitas, uid), ref(COLECAO.vitrine, uid), ref(COLECAO.pendentes, uid), ref(COLECAO.cotas, uid)]);
  if (alvo.documentoChave) {
    const reserva = await getDoc(ref(COLECAO.documentos, alvo.documentoChave)).catch(() => null);
    if (reserva && reserva.exists() && reserva.data().uid === uid) await deleteDoc(reserva.ref);   // só se a reserva for DESTA conta
  }
  await deleteDoc(ref(COLECAO.usuarios, uid));
  return conta;
}

/* ---------- 8. LIBERAR ACESSO ---------- */
// Link de nova senha para o e-mail da conta (a pessoa cria a senha sozinha; o adm nunca vê)
async function enviarLinkSenha(email, conta = {}) {
  await souAdm("contas");
  const e = String(email || "").trim().toLowerCase();
  if (!e) throw falha("auth/missing-email");
  await sendPasswordResetEmail(auth, e);
  // O link não grava nada no banco: o registro é feito pela tela (não é conferido pelas regras)
  try { await registrarSozinho({ acao: "link-senha", alvoTipo: "conta", alvoId: conta.uid || e, alvoNome: conta.nome || e }); } catch (_) { /* o link já foi */ }
}
// Cadastro que nunca confirmou o e-mail: apagar libera o e-mail para cadastrar de novo
async function apagarPendente(uid, criadoEm, email = "") {
  await souAdm("contas");
  const ms = criadoEm && typeof criadoEm.toMillis === "function" ? criadoEm.toMillis() : 0;
  const lote = writeBatch(db);
  registrar(lote, { acao: "apagar-pendente", alvoTipo: "pendente", alvoId: uid, alvoNome: email }, `pendente_${uid}_${ms}`);
  lote.delete(ref(COLECAO.pendentes, uid));
  await lote.commit();
}
// CPF/CNPJ reservado SEM conta (cadastro que parou no meio, conta apagada pelo console…)
async function liberarReserva(chave) {
  await souAdm("contas");
  const s = await getDoc(ref(COLECAO.documentos, chave));
  if (!s.exists()) return;                                       // já estava livre
  const donoUid = s.data().uid;
  const dono = await getDoc(ref(COLECAO.usuarios, donoUid)).catch(() => null);
  if (dono && dono.exists() && dono.data().documentoChave === chave) throw falha("RESERVA_EM_USO");
  const lote = writeBatch(db);
  registrar(lote, { acao: "liberar-documento", alvoTipo: "reserva", alvoId: chave, alvoNome: chave.startsWith("cpf") ? "CPF" : "CNPJ" }, `liberar_${chave}_${donoUid}`);
  lote.delete(s.ref);
  await lote.commit();
}

/* ---------- 9. PARA A TELA ---------- */
window.SDUsuariosAdm = Object.freeze({
  LIMITES, CAMPOS_EDITAVEIS, PALAVRA_EXCLUIR, mensagem,
  listar, suspender, reativar, marcar, editar, excluirConta, encerrarSessoes, conferirCnpj,
  enviarLinkSenha, apagarPendente, liberarReserva
});
document.dispatchEvent(new CustomEvent("sd:usuarios-adm-pronto"));
