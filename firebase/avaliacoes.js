/* =====================================================================
   S.D — AVALIAÇÕES (firebase/avaliacoes.js) · v0.9.1
   Regras (decididas pelo Matteo):
     - Só avalia quem teve o serviço CONFIRMADO ("prestado"). 1 avaliação por serviço.
     - Anônima por padrão: o nome só aparece se o cliente marcar "Mostrar meu nome".
     - O prestador NÃO descobre quem avaliou: a avaliação não guarda o cliente nem
       o orçamento, e a data é só o MÊS.
     - O prestador pode responder (1 resposta, pode editar). O adm pode excluir (moderação).

   Banco (regras: firebase/firestore.rules, área 90):
     avaliacoes/{id}               PÚBLICA para clientes e adm; o prestador lê só as dele
       { prestadorUid, prestadorNome, categoria, servico, estrelas (1–5), comentario,
         autor ("" = anônima), mes ("AAAA-MM"), editado?, resposta?, respondidoEm? }
     avaliacoesFeitas/{clienteUid} PRIVADA (só o cliente e o adm)
       { itens: { idDaAvaliação: idDoOrçamento }, ultima }

   Leituras (plano grátis): cliente/adm leem as mais novas de uma vez (LIMITES.lerTodas);
   o prestador lê as dele. Os filtros da página funcionam na tela, sem ler de novo.
   ===================================================================== */
import { db, auth, pronto, meusDados, mensagemErro, COLECAO, comCota, ator, podeComo, erro } from "./firebase.js";
import {
  doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, writeBatch, collection, query, where, orderBy, limit, serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.14.0/firebase-firestore-lite.js";

/* ---------- 1. LIMITES ← MUDE AQUI (iguais às regras do banco) ---------- */
export const LIMITES = {
  comentario: 500,      // letras no comentário
  resposta: 500,        // letras na resposta do prestador
  lerTodas: 200,        // cliente/adm: quantas avaliações (as mais novas) a página lê de uma vez
  lerDoPrestador: 300,  // prestador (e perfil público): avaliações de um prestador
  lerDaArea: 300        // busca de prestadores (v0.9.2): avaliações de 1 tipo de serviço, para a média por área
};
const C = { publica: COLECAO.avaliacoes, feitas: COLECAO.avaliacoesFeitas, orcamentos: COLECAO.orcamentos };

/* ---------- 2. APOIO ---------- */
const mesAtual = () => new Date().toISOString().slice(0, 7);         // UTC, igual ao relógio das regras
const ehCliente = (tipo) => tipo === "cliente-cpf" || tipo === "cliente-cnpj";
function exigirLogin() {
  const u = auth && auth.currentUser;
  if (!u) throw Object.assign(new Error("SEM_LOGIN"), { code: "SEM_LOGIN" });
  return u;
}
const limparTexto = (t, max) => String(t || "").replace(/\s+\n/g, "\n").trim().slice(0, max);
const limparEstrelas = (n) => Math.min(5, Math.max(1, parseInt(n, 10) || 0));
const doDoc = (d) => ({ id: d.id, ...d.data() });

/* ---------- 3. ESTADO (o que a pessoa logada já avaliou) ---------- */
const estado = { itens: null, notas: new Map() };                    // itens: { idDaAvaliação: idDoOrçamento } · notas: idDoOrçamento → estrelas
const avisar = () => document.dispatchEvent(new CustomEvent("sd:avaliacoes-mudou"));

// Itens da pessoa (só clientes têm). Sem documento = nada avaliado ainda.
export async function feitas(forcar = false) {
  await pronto;
  const u = auth && auth.currentUser;
  if (!u) return {};
  if (estado.itens && !forcar) return { ...estado.itens };
  try {
    const s = await getDoc(doc(db, C.feitas, u.uid));
    estado.itens = s.exists() ? { ...(s.data().itens || {}) } : {};
  } catch (e) {
    if (e.code !== "permission-denied") throw e;
    estado.itens = {};
  }
  return { ...estado.itens };
}
// idDoOrçamento → idDaAvaliação (para saber se um serviço já foi avaliado)
export async function porOrcamento() {
  const itens = await feitas();
  return Object.fromEntries(Object.entries(itens).map(([av, orc]) => [orc, av]));
}

/* ---------- 4. LER ---------- */
// Cliente e adm: as mais novas de todos os prestadores
export async function todas() {
  await pronto;
  const r = await getDocs(query(collection(db, C.publica), orderBy("mes", "desc"), limit(LIMITES.lerTodas)));
  return r.docs.map(doDoc);
}
// Avaliações de 1 prestador (o próprio prestador, clientes e adm)
export async function doPrestador(uid) {
  await pronto;
  const r = await getDocs(query(collection(db, C.publica), where("prestadorUid", "==", uid), limit(LIMITES.lerDoPrestador)));
  return r.docs.map(doDoc);
}
// v0.9.2: avaliações de 1 tipo de serviço (busca de prestadores → filtro e nota "por área")
export async function daArea(categoria) {
  await pronto;
  if (!categoria) return [];
  const r = await getDocs(query(collection(db, C.publica), where("categoria", "==", String(categoria)), limit(LIMITES.lerDaArea)));
  return r.docs.map(doDoc);
}
// Prestador logado: as que ele recebeu · v0.9.7: funcionário com "Responder avaliações" vê as da empresa
export async function recebidas() {
  await pronto;
  exigirLogin();
  const a = await ator();
  if (!podeComo(a, "avaliacoes")) throw erro("SEM_PERMISSAO_EQUIPE");
  return doPrestador(a.uid);
}
// As que a pessoa logada fez (lidas uma a uma pelo id; as apagadas pelo prestador/adm somem)
export async function minhas() {
  const itens = await feitas();
  const lidas = await Promise.all(Object.entries(itens).map(async ([id, orcamentoId]) => {
    try { const s = await getDoc(doc(db, C.publica, id)); return s.exists() ? { ...doDoc(s), orcamentoId } : null; }
    catch (_) { return null; }
  }));
  const lista = lidas.filter(Boolean);
  estado.notas = new Map(lista.map((a) => [a.orcamentoId, a.estrelas]));
  return lista;
}
// Nota que o cliente deu a um serviço (null = ainda não avaliou). Vale depois de minhas().
export const notaDoServico = (orcamentoId) => (estado.notas.has(orcamentoId) ? estado.notas.get(orcamentoId) : null);
// Média e total de uma lista (sem lista = 0)
export function resumo(lista) {
  const total = lista.length;
  const soma = lista.reduce((s, a) => s + (Number(a.estrelas) || 0), 0);
  const porNota = [5, 4, 3, 2, 1].map((n) => ({ nota: n, qtd: lista.filter((a) => a.estrelas === n).length }));
  return { total, media: total ? Math.round((soma / total) * 10) / 10 : 0, porNota };
}

/* ---------- 5. CLIENTE: AVALIAR, EDITAR, EXCLUIR ----------
   orcamento = registro "prestado" do cliente (componentes/pedidos → SDPedidosDados.lista())
   Grava a avaliação e o item privado no MESMO envio (as regras conferem os dois). */
export async function avaliar(orcamento, { estrelas, comentario, mostrarNome }) {
  await pronto;
  const u = exigirLogin();
  const eu = await meusDados();
  if (!eu || !ehCliente(eu.tipo)) throw Object.assign(new Error("SO_CLIENTE"), { code: "permission-denied" });
  if (!orcamento || orcamento.situacao !== "prestado" || orcamento.clienteUid !== u.uid) throw Object.assign(new Error("NAO_PRESTADO"), { code: "NAO_PRESTADO" });
  const itens = await feitas(true);
  if (Object.values(itens).includes(orcamento.id)) throw Object.assign(new Error("JA_AVALIADO"), { code: "JA_AVALIADO" });
  const ref = doc(collection(db, C.publica));                          // id novo de 20 letras/números
  const dados = {
    prestadorUid: orcamento.prestadorUid, prestadorNome: orcamento.prestadorNome || "",
    categoria: orcamento.categoria || "", servico: orcamento.servico || "",
    estrelas: limparEstrelas(estrelas), comentario: limparTexto(comentario, LIMITES.comentario),
    autor: mostrarNome ? (orcamento.clienteNome || "") : "", mes: mesAtual()
  };
  const novos = { ...itens, [ref.id]: orcamento.id };
  // v0.9.7: avaliação + item privado + limite do dia (cotas), tudo no MESMO envio (regras 90 e 06)
  await comCota("avaliacoes", (lote) => {
    lote.set(ref, dados);
    lote.set(doc(db, C.feitas, u.uid), { itens: novos, ultima: ref.id });
  });
  estado.itens = novos;
  estado.notas.set(orcamento.id, dados.estrelas);
  avisar();
  return { id: ref.id, ...dados, orcamentoId: orcamento.id };
}
// Muda estrelas, comentário e se mostra o nome (o nome é o mesmo do orçamento)
export async function editar(id, { estrelas, comentario, mostrarNome, nome }) {
  await pronto;
  exigirLogin();
  const campos = {
    estrelas: limparEstrelas(estrelas), comentario: limparTexto(comentario, LIMITES.comentario),
    autor: mostrarNome ? String(nome || "") : "", editado: true
  };
  await updateDoc(doc(db, C.publica, id), campos);
  if (estado.itens && estado.itens[id]) estado.notas.set(estado.itens[id], campos.estrelas);
  avisar();
  return campos;
}
// Apaga a avaliação e tira o item privado (LGPD: quem avaliou pode apagar quando quiser)
export async function excluir(id) {
  await pronto;
  const u = exigirLogin();
  const itens = await feitas(true);
  const resto = { ...itens };
  delete resto[id];
  const lote = writeBatch(db);
  lote.delete(doc(db, C.publica, id));
  lote.set(doc(db, C.feitas, u.uid), { itens: resto, ultima: id });
  await lote.commit();
  if (itens[id]) estado.notas.delete(itens[id]);
  estado.itens = resto;
  avisar();
}

/* ---------- 6. PRESTADOR: RESPONDER (texto vazio = apaga a resposta) ---------- */
export async function responder(id, texto) {
  await pronto;
  exigirLogin();
  const resposta = limparTexto(texto, LIMITES.resposta);
  await updateDoc(doc(db, C.publica, id), { resposta, respondidoEm: serverTimestamp() });
  avisar();
  return resposta;
}

/* ---------- 7. ADM: EXCLUIR (moderação: ofensa, dado pessoal, propaganda) ----------
   v0.9.7: só adm com "moderar" + registro "avaliacao_<id>" no MESMO envio (regras 90 e 96) */
export async function excluirComoAdm(id, { motivo = "Moderação: ofensa, dado pessoal ou propaganda", nome = "" } = {}) {
  await pronto;
  const R = await import("./registro-adm.js");
  await R.papel();
  R.exigir("moderar");
  const lote = writeBatch(db);
  R.registrar(lote, { acao: "apagar-avaliacao", alvoTipo: "avaliacao", alvoId: id, alvoNome: nome ? "Avaliação de " + nome : "Avaliação", motivo }, "avaliacao_" + id);
  lote.delete(doc(db, C.publica, id));
  await lote.commit();
  avisar();
}

/* ---------- 8. EXCLUIR A CONTA (chamado por firebase.js → excluirConta, no MESMO envio) ----------
   Cliente: apaga as avaliações que fez + o documento privado.
   Prestador: apaga as avaliações que recebeu. Devolve quantas entraram no envio. */
export async function apagarDaConta(lote, uid, tipo, maximo = 90) {
  let refs = [];
  if (ehCliente(tipo)) {
    const itens = await feitas(true).catch(() => ({}));
    refs = Object.keys(itens).map((id) => doc(db, C.publica, id));
    lote.delete(doc(db, C.feitas, uid));
  } else if (tipo === "prestador") {
    const r = await getDocs(query(collection(db, C.publica), where("prestadorUid", "==", uid), limit(maximo))).catch(() => null);
    refs = r ? r.docs.map((d) => d.ref) : [];
  }
  refs.slice(0, maximo).forEach((ref) => lote.delete(ref));
  return refs.length;
}

/* ---------- 9. PARA AS TELAS ---------- */
window.SDAvaliacoesDados = Object.freeze({
  LIMITES, feitas, porOrcamento, todas, doPrestador, daArea, recebidas, minhas, notaDoServico, resumo,
  avaliar, editar, excluir, responder, excluirComoAdm, mensagemErro
});
document.dispatchEvent(new CustomEvent("sd:avaliacoes-pronto"));
