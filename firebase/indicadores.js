/* =====================================================================
   S.D — INDICADORES DO ADM (firebase/indicadores.js) · v0.9.6
   Lê o que a aba "Indicadores" (perfil-adm/indicadores-adm.js) precisa para
   os gráficos e tabelas. Carregado SÓ quando o adm abre a aba.

   O que lê (o adm já tem permissão nas regras publicadas):
     usuarios · vitrine · orcamentos · avaliacoes · avaliacoesFeitas
   Leituras do plano grátis: 1 leitura por documento, a cada "Atualizar dados".
     Ex.: 300 contas + 2.000 orçamentos = ~2.300 leituras (o limite grátis é 50.000 por dia).
     Os orçamentos somem sozinhos em 1 ano, então a conta não cresce sem parar.
   O que grava (regras v0.9.7, área 25 — adm com a permissão "indicadores"):
     vitrine/{uid}.resposta = { horas, total, em }  → "Costuma responder em …" na busca e no perfil.
   ===================================================================== */
import { db, pronto, COLECAO } from "./firebase.js";
import {
  getDocs, collection, doc, writeBatch, serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.14.0/firebase-firestore-lite.js";

/* ---------- 1. LER TUDO DE UMA VEZ ---------- */
const ler = (nome) => getDocs(collection(db, nome)).then((r) => r.docs.map((d) => ({ id: d.id, ...d.data() })));

// Cada coleção separada: se uma falhar, as outras aparecem (erros vão em "falhas")
export async function lerTudo() {
  await pronto;
  const nomes = { usuarios: COLECAO.usuarios, vitrine: COLECAO.vitrine, orcamentos: COLECAO.orcamentos,
    avaliacoes: COLECAO.avaliacoes, feitas: COLECAO.avaliacoesFeitas };
  const saida = { falhas: {} };
  await Promise.all(Object.entries(nomes).map(async ([chave, nome]) => {
    try { saida[chave] = await ler(nome); }
    catch (e) { saida[chave] = []; saida.falhas[chave] = e.code || String(e); }
  }));
  return saida;
}

/* ---------- 2. PUBLICAR O TEMPO DE RESPOSTA NA BUSCA ----------
   lista = [{ uid, horas, total }] (calculado na tela com os orçamentos reais).
   v0.9.7: só adm com "indicadores" (regras, área 25). Lotes PEQUENOS: cada gravação confere a
   permissão do adm nas regras, e o Firebase aceita até 20 consultas desse tipo por envio.
   No fim, 1 registro da ação (feito pela tela). */
const POR_LOTE = 8;
export async function publicarRespostas(lista) {
  await pronto;
  let gravados = 0;
  for (let i = 0; i < lista.length; i += POR_LOTE) {
    const lote = writeBatch(db);
    lista.slice(i, i + POR_LOTE).forEach((r) => lote.update(doc(db, COLECAO.vitrine, r.uid), {
      resposta: { horas: Math.round(Number(r.horas) * 10) / 10, total: Math.round(Number(r.total)), em: serverTimestamp() }
    }));
    await lote.commit();
    gravados += Math.min(POR_LOTE, lista.length - i);
  }
  try {
    const R = await import("./registro-adm.js");
    await R.papel();
    await R.registrarSozinho({ acao: "tempo-resposta", alvoTipo: "vitrine", alvoId: "busca", alvoNome: "Tempo de resposta na busca", detalhe: `${gravados} prestadores` });
  } catch (_) { /* a publicação já foi feita */ }
  return gravados;
}
