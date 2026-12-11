# Componentes

Peças prontas usadas por várias páginas. Mude aqui e todas as páginas mudam juntas.

## Peças
| Pasta | O que faz | Usada em |
|---|---|---|
| `utilidades/` | Funções comuns: formatar telefone, CEP, data e R$; conferir CPF/CNPJ; estrelas; fotos; pop-up. | Quase todas |
| `confirmacao/` | Pop-up **"Tem certeza?"** antes de excluir ou editar. **Padrão do site.** | Perfis e quadro |
| `formulario/` | Visual dos campos (caixas de texto, listas, erros). | Formulários |
| `endereco/` | Campos de endereço: o CEP preenche rua, bairro, cidade e UF. | Cadastro e perfis |
| `senha/` | Regra da senha (6+ caracteres) e medidor de força. | Cadastro, perfis, recuperação |
| `perfil-base/` | Partes comuns dos 4 perfis: abas, telefones, editar, excluir, botões liga/desliga. | Perfis |
| `carrossel/` | Fotos passando para os lados, com legenda. | Perfis e quadro |
| `kanban-servicos/` | Quadro do prestador: Contatos → Orçado → A realizar → Prestados + Encerrados (v0.8.0, ações por botão). | Seus Serviços (v0.8.7) |
| `pedidos/` | **v0.8.0** Aviso de cobrança, Pedir contato, "Você fez orçamento?", formulário do orçamento, bloco "Em orçamento". **v0.9.6:** comparar orçamentos lado a lado, linha do tempo do pedido, tempo de resposta e aviso pelo WhatsApp. Carregado sozinho por `firebase/pedidos.js`. | Todas (logado) |
| `avisos/` | **v0.8.0** Sino de avisos na NavBar. Carregado sozinho por `firebase/pedidos.js`. | Todas (logado) |
| `denunciar/` | **v0.9.6** Botão e pop-up **Denunciar** (prestador ou avaliação); v0.9.7: regras publicadas (1 por alvo, até 5 por dia); se o banco recusar, oferece o e-mail. | Perfil do prestador, busca, perfis dos clientes, Avaliações, perfil do adm |
| `servicos-realizados/` | Histórico de serviços do cliente, com as fotos do serviço finalizado (lidas ao abrir) e "Adicionar fotos". | Perfis CPF e CNPJ |
| `datahora/` | Campo de data/hora: digitar, rodinhas (relógio) ou calendário; horários da semana; **v0.9.0** barra de horário com início e fim (filtro). | Perfis CNPJ e Prestador · Localizar prestador |
| `lista-escolha/` | Escolher vários itens de uma lista (sem repetir), com "×" para remover. | Perfil do prestador |
| `mapa/` | Mapa grátis (MapLibre + OpenFreeMap). | Localizar prestador |
| `ver-como/` | **v0.8.5** Barra do adm: ver a página como Visitante, Cliente CPF, Cliente CNPJ ou Prestador. | Início |

## Como usar uma peça
1. Coloque o `.css` dela no `<head>`, depois do `base.css`.
2. Coloque o `.js` dela depois de `utilidades.js` e antes do script da página.
3. Leia o comentário no topo do `.js`: ele mostra como usar.

## Padrões que valem para todas
- Excluir ou editar → sempre `SDConfirmar(...)` antes.
- Botão liga/desliga → cadastrado em `configuracoes/interruptores.js`.
- Só cores do `base.css` (`var(--cor-...)`).

## equipe/ (v0.9.7)
Bloco **Funcionários da empresa** no perfil do prestador e da empresa cliente (só o dono vê): convidar por e-mail com permissões, copiar/enviar o link pelo WhatsApp, mudar permissões, pausar e remover. `equipe.css` também estiliza a página do convite (`convite/`) e o perfil do funcionário (`perfil-equipe/`). Dados: `firebase/equipe.js`.

