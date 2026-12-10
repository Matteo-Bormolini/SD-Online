# Regras do banco pendentes (v0.9.6)

Pedido do Matteo (10/12/2026): **não mexer em `firebase/firestore.rules` agora**. Aqui está só a lista do que precisa mudar.
O texto completo das regras novas sai quando o Matteo pedir ("10 - Vou solicitar as novas regras").

**Até publicar, o site funciona assim (testado com banco falso):**
- **Denunciar:** o banco recusa → o pop-up oferece **Enviar por e-mail** (`sd.online.suporte@gmail.com`) com o texto pronto. Nada se perde.
- **Indicadores → Denúncias:** mostra "As regras do banco ainda não têm a coleção de denúncias".
- **Indicadores → Publicar tempo de resposta na busca:** o banco recusa e a tela diz o motivo. A comparação de orçamentos do cliente **já mostra** "Respondeu em …" (usa as datas que já existem).
- Todo o resto da Parte 5 (logo, título, comparar, linha do tempo, telas vazias, WhatsApp, gráficos) **não depende** de regra nova.

## 1. Coleção nova `denuncias/{uid_alvoTipo_alvoId}`
| Ação | Quem | Conferir |
|---|---|---|
| Criar | Conta logada e ativa (cliente ou prestador) | id = `<uid de quem denuncia>_<alvoTipo>_<alvoId>` (1 denúncia por pessoa para cada alvo) · campos só: `de, deTipo, alvoTipo, alvoId, alvoNome, motivo, texto, pagina, situacao, criadoEm, apagarEm` · `de` = quem está logado · `alvoTipo` em `prestador, avaliacao` · `motivo` em `golpe, falso, ofensa, servico, avaliacao, outro` · `texto` de 10 a 1.000 letras · `alvoNome` até 120 · `pagina` até 40 · `situacao` = `aberta` · `criadoEm` = hora do servidor · `apagarEm` no futuro (até ~1 ano) |
| Ler / listar | Só o adm | — |
| Mudar | Só o adm | Só `situacao` (`aberta`, `resolvida`, `descartada`) e `resolvidoEm` (= hora do servidor) |
| Apagar | Só o adm | — |
| Editar a própria | Ninguém | A pessoa não edita nem lê a denúncia depois de enviar |

Limpeza de 1 ano: sem servidor, o adm apaga as vencidas (pode virar um botão na aba Indicadores depois).

## 2. Campo novo `vitrine/{uid}.resposta` (tempo de resposta)
`resposta = { horas: número, total: número inteiro, em: hora do servidor }` — gravado **só pelo adm** (aba Indicadores), calculado com as datas reais dos orçamentos (`contatoEm` → `respondidoEm`). O prestador não consegue escrever um tempo falso.
- **Adm (área 20, `marcasDoAdm`):** aceitar também a chave `resposta`, com: só `horas, total, em` · `horas` de 0 a 8.760 · `total` inteiro de 0 a 100.000 · `em` = hora do servidor.
- **Prestador (área 20, `vitrineOk`):** aceitar a chave `resposta` na lista de campos e exigir que fique **igual à que já está** (como já é feito com `servicosConcluidos`). O site do prestador já copia o valor ao salvar o perfil (`firebase/firebase.js → publicarVitrine`).

## 3. O que NÃO muda
- `orcamentos`, `avisos`, `avaliacoes`, `usuarios`: nada novo. A aba Indicadores só **lê** o que o adm já pode ler.
- Avisos fora do site: são pelo WhatsApp com mensagem pronta (nada é gravado). Notificação no celular (push) fica para o app (PWA) — vai precisar de uma coleção própria para as inscrições.

## 4. Política de Privacidade
Já atualizada nesta versão (mesma versão dos textos, 2026-12-10, ainda não publicada): denúncias (o que é guardado, quem vê, 1 ano) e o tempo de resposta do prestador na busca.
