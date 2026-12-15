# Banco de dados (Firestore)

Banco **Firestore** (Firebase, plano grátis). Só a pasta `firebase/` fala com ele. Regras: `firebase/firestore.rules` (áreas 00–97, v0.9.7).
Senha: só no **Firebase Authentication** (com hash). Ninguém vê, nem o adm.

## Mapa das coleções
| Coleção | id do documento | Guarda | Lê | Grava | Apaga |
|---|---|---|---|---|---|
| `usuarios` | uid do login | Dados da conta (por tipo, abaixo) | dono (mesmo suspenso), adm | dono (só campos do seu tipo), adm | dono (junto com `documentos`), adm (não outro adm) |
| `cadastrosPendentes` | uid | Cadastro esperando o e-mail ser confirmado (`dados`, `criadoEm`) | dono, adm | dono | dono, adm (aba Usuários) |
| `documentos` | `cpf-<11>` ou `cnpj-<14>` | `{ uid, tipo, criadoEm }` → 1 conta por CPF/CNPJ | adm | dono (junto com o perfil) | dono (ao excluir a conta), adm |
| `vitrine` | uid do prestador | Cartão **público** (cópia resumida do perfil, sem CPF/CNPJ, e-mail ou endereço) + `servicosConcluidos` (v0.9.2) + `verificado`, `destaque`, `suspenso` (v0.9.4) | clientes, adm, o próprio | o próprio prestador · o cliente só soma +1 em `servicosConcluidos` ao confirmar o serviço · o adm só `verificado`, `destaque` e `suspenso` (área 25) | o próprio, adm |
| `configuracoes` | `site` | Comandos do site: `conferirDocumentos`, `mostrarDestaques` | todos | adm | — |
| `orcamentos` | `<pedidoId>_<prestadorUid>` | 1 contato/orçamento por prestador em cada pedido | cliente e prestador dele, adm | cada lado só o que é seu (área 50) | cliente, prestador (se terminou), adm |
| `avisos` | `<orcamentoId>_<tipo>` | Sino: 1 aviso de cada tipo por orçamento | quem recebe | quem participa do orçamento (tipo = situação real) | quem recebe, adm (pelo id, sem ler; ao excluir uma conta) |
| `fotos` | aleatório | 1 foto compactada (texto) por documento | dono, adm, clientes (trabalho), prestador do contato (pedido e servico) | dono | dono, adm |
| `divulgacoes` | aleatório | Comunicados, anúncios, eventos e grupos da Home | por público (área 80), adm | adm | adm |
| `avaliacoes` | aleatório (20) | 1 avaliação **pública e anônima**: prestador, área, serviço, estrelas, comentário, nome (só se o cliente marcar), **mês**, resposta | clientes, adm, o prestador (só as dele) | cliente que teve o serviço confirmado (área 90); prestador só a resposta | quem avaliou, adm, prestador ao excluir a conta |
| `denuncias` | `<uid de quem denuncia>_<alvoTipo>_<alvoId>` | **v0.9.7** Denúncia: de, deTipo, alvo, motivo, texto, situação (aberta · resolvida · descartada), apagarEm (1 ano) | moderação, quem denunciou (a própria) | cliente (prestador ou avaliação), prestador (avaliação do próprio perfil) · até 5 por dia · moderação muda só a situação (com registro) | moderação (vencida ou com registro) |
| `registros` | aleatório · ou fixo: `exclusao_<uid>`, `liberar_<chave>_<uid>`, `pendente_<uid>_<data>`, `avaliacao_<id>`, `foto_<id>`, `divulgacao_<id>`, `denuncia_<id>` | **v0.9.7** Registro do adm: por, porNome, acao, alvoTipo, alvoId, alvoNome, motivo, detalhe, em, apagarEm (5 anos) | Master e quem tem "Registro de todos"; cada adm os dele | adm, no MESMO envio da ação | ninguém pelo site |
| `cotas` | uid | **v0.9.7** Limites do dia: dia (hora da última soma), fotos, contatos, denuncias, avaliacoes | dono, moderação | dono, junto com a foto/contato/denúncia/avaliação nova (+1) | dono ao excluir a conta, exclusão pelo adm |
| `avaliacoesFeitas` | uid do cliente | **Privado:** `itens` { idDaAvaliação: idDoOrçamento } → 1 avaliação por serviço | dono, adm | dono (junto com a avaliação) | dono (vazio ou ao excluir a conta), adm |
| `contatosPar` | `<clienteUid>_<prestadorUid>_<tipo de serviço>` | **v0.9.7** Anti-spam: último contato NOVO (orcamentoId, em, apagarEm 30 dias) | cliente, prestador, adm (excluir) | cliente/funcionário, só junto com o contato novo | prestador, cliente ao excluir a conta, adm, servidor (vencido) |
| `equipes` | `<empresaUid>_<funcionarioUid>` | **v0.9.7** Funcionário: empresa (uid, tipo, nome, região), nome, e-mail, `permissoes` {contatos, avaliacoes}, `ativo`, convite | dono da empresa, o funcionário, adm | funcionário cria ao aceitar o convite; dono muda permissões/ativo (senha recente) | dono, o funcionário, adm |
| `convites` | código aleatório (24) | **v0.9.7** Convite: empresa, e-mail, permissões, apagarEm (7 dias) | quem tem o link (só pelo código); dono lista os dele | dono (senha recente, até 10 por dia) | dono, quem aceitou (mesmo envio), vencido, adm, servidor |
| `tokensPush` | uid | **v0.9.7** Aparelhos com avisos no celular: `tokens` [{t, em, nav}] (até 5) | dono | dono | dono, adm, servidor (token inválido) |
| `sistema` | `push` · `limpeza` | **v0.9.7** Como foi a última rodada do servidor (Cloudflare) | adm | só o servidor | — |

## Relações (quem aponta para quem)
```
usuarios/{uid} ──1:1── vitrine/{uid}            (só prestador)
usuarios/{uid} ──1:1── documentos/{cpf|cnpj-…}  (chave = usuarios.documentoChave)
orcamentos.clienteUid / prestadorUid ──► usuarios/{uid}
orcamentos.pedidoId  = agrupa os prestadores chamados no MESMO pedido (mesmo cliente + mesmo serviço)
orcamentos.fotos[] / fotosServico[] ──► fotos/{id}   (fotos.ref = id do orçamento)
avisos.orcamentoId   ──► orcamentos/{id}
usuarios.fotosTrabalho[] / fotosLocal[] ──► fotos/{id}
avaliacoes.prestadorUid ──► usuarios/{uid} (prestador)      — SEM ligação com o cliente ou o orçamento
avaliacoesFeitas/{clienteUid}.itens ──► avaliacoes/{id} e orcamentos/{id}   (só o cliente e o adm leem)
```

## Campos de `usuarios`
- **Todos:** `tipo` (cliente-cpf · cliente-cnpj · prestador · adm) · `email` · `documento` · `documentoChave` · `telefones` [{ numero, principal }] · `cep`, `endereco`, `numero`, `complemento`, `bairro`, `cidade`, `uf` · `local` { lat, lng, precisao } · `interruptores` { localizacao, mostrar-contatos, compartilhar-dados-cpf, destaque } · `foto` · `aceite` { versao, em } (v0.9.3: aceite dos Termos; só a própria conta grava, ninguém apaga) · `ultimoAcesso` (v0.9.4: hora do servidor; só a própria conta grava, ao entrar e no máximo 1 vez por hora) · `criadoEm`, `atualizadoEm`.
- **CPF:** `nome`, `compartilharDados`, `compartilharDadosEm`.
- **CNPJ:** `razaoSocial`, `nomeFantasia`, `responsavelNome`, `responsavelCargo`, `tipoEstabelecimento`, `autorizacaoExibir` (v0.9.8: não é mais gravado; só contas antigas têm), `contatoNome`, `contatoFuncao`, `contatoTelefone`, `horarioVisitas`, `fotosLocal`.
- **Prestador:** os do CNPJ (menos local/visitas) + `areaAtuacao`, `especialidades`, `certificacoes`, `sobre`, `anoInicio`, `raioKm`, `emergencia`, `horarioAtendimento`, `cidadesAtendidas`, `cobraVisita`, `valorVisita`, `fotosTrabalho`, `cnpjConsulta`. Antigos (só podem ser apagados): `horario`, `bairrosAtendidos`.
- **Só o adm muda:** `tags`, `avaliacao` { media, total }, `servicosAnteriores`, `cargoBase`, `verificado`, `interruptores.destaque` · **v0.9.4:** `suspenso`, `suspensoEm`, `suspensoMotivo` (só conta de cliente ou prestador; nunca a própria nem outro adm).
- **v0.9.7:** `registroAdm` (id do registro da última ação do adm; só o adm) · `permissoes` { contas, excluir, moderar, comandos, divulgacoes, indicadores, registro } (só em conta adm; só o Master muda) · `sessoesDesde` (dono = hora do login dele em "Sair dos outros aparelhos"; adm = hora do servidor em "Encerrar sessões") · `master` (marca só para a tela; as regras só aceitam true na conta do `MASTER_UID`).
- **Sessão encerrada (v0.9.7):** quem entrou ANTES de `sessoesDesde` não lê nem grava nada (área 01: `bloqueada()`), menos o próprio perfil (a tela avisa e manda para o login).
- **Conta suspensa (v0.9.4):** as regras barram tudo (área 01: `logado()` confere `suspenso`), menos ler o próprio perfil (a tela avisa e sai). O CPF/CNPJ continua reservado.
- **Adm:** `nome` + comuns.

## Campos de `orcamentos`
`pedidoId`, `clienteUid`, `prestadorUid`, `situacao`, `origem` (whatsapp · pedido), `categoria`, `servico`, `clienteNome`, `clienteTipo`, `clienteRegiao`, `prestadorNome` · datas `contatoEm`, `ultimoContatoEm`, `respondidoEm`, `decididoEm`, `concluidoEm`, `prestadoEm`, `atualizadoEm`, `apagarEm` (+1 ano) · `orcamento` { descricao, valorTotal, validadeDias, … } · `mensagem`, `fotos`, `whatsapp` (só "Pedir contato") · `fotosServico` (v0.9.2: até 6 fotos do serviço finalizado, do cliente) · `arquivadoPrestador`.
Situações: `contato` → `orcado` | `nao-orcou` | `expirado` → `escolhido` | `nao-escolhido` | `cancelado` | `encerrado` → `concluido` → `prestado`.

## Limpeza automática
**v0.9.7:** o servidor (`servidor/cloudflare-worker.js`, Cloudflare grátis) apaga a cada hora, em rodízio: orçamentos de 1 ano (com as fotos), avisos (30 dias), denúncias (1 ano), registros (5 anos), `contatosPar` (30 dias), convites (7 dias), `cotas` antigas, `cadastrosPendentes` e logins sem e-mail confirmado (7 dias). Continua também a limpeza feita quando a pessoa abre o site (abaixo).

### Na tela (quando a pessoa abre o site)
- Contato sem resposta há 10 dias → `expirado`.
- Orçamento com mais de 1 ano → apagado (o cliente apaga também as fotos do "Pedir contato").
- Aviso com mais de 30 dias → apagado.
- Cliente apaga um contato → as fotos dele (pedido e serviço finalizado) saem junto.

## Índices (Firestore → Índices → Compostos)
Só 1 é usado: `divulgacoes` · `situacao` (Crescente) + `publico` (Crescente). O índice antigo `situacao` + `atividades` não é mais usado (pode apagar).

## Pontos em aberto
- **Destaque pago (v0.9.4):** o adm liga na aba Usuários → vai para `interruptores.destaque` (perfil) e `vitrine.destaque` no mesmo envio; a busca mostra (se o comando "Mostrar destaques" estiver ligado). Cobrança: depois do MVP.
- **Média do prestador:** calculada na tela com as avaliações lidas (não fica gravada). O campo antigo `usuarios.avaliacao` não é mais usado.
- `cadastrosPendentes` abandonado (pessoa nunca confirmou o e-mail) fica no banco; o adm apaga na aba **Usuários** → Situação "Esperando e-mail" (v0.9.4).
