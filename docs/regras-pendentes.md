# Regras do banco pendentes

**Nada pendente desde a v0.9.7 (11/12/2026).** O que estava aqui na v0.9.6 entrou em `firebase/firestore.rules` v0.9.7:

| Pendência da v0.9.6 | Onde está agora |
|---|---|
| Coleção `denuncias` | Área 95 (cliente denuncia prestador ou avaliação; prestador só avaliação do próprio perfil; 1 por pessoa e alvo; até 5 por dia; moderação resolve com registro) |
| `vitrine.resposta` (tempo de resposta) | Área 25 (`tempoResposta()`: adm com a permissão "Indicadores"; o prestador só repete) |

Como publicar: [`docs/seguranca-adm.md`](seguranca-adm.md), item 1 (inclui o UID do Master).
