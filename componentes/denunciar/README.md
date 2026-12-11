# Denunciar (v0.9.6)

Botão + pop-up para o cliente (ou qualquer conta) avisar a S.D sobre um **prestador** ou uma **avaliação**.

## Onde aparece
| Página | Onde | Quem vê o botão |
|---|---|---|
| Perfil do prestador (visão do cliente) | Embaixo do WhatsApp/Ligar | Clientes |
| Localizar prestador | Embaixo dos botões do cartão do prestador | Clientes |
| Serviços do cliente | "Ver detalhes" do orçamento | Clientes |
| Avaliações | Em cada avaliação (menos as suas) | Clientes e o prestador avaliado |

## Como funciona
1. A pessoa escolhe o **motivo** e escreve o que aconteceu (10 a 1.000 letras).
2. O envio vai para a coleção `denuncias` (`firebase/denuncias.js`, baixado só ao enviar). 1 denúncia por pessoa para cada alvo.
3. **Se o banco recusar** (sem internet ou outro erro): o pop-up oferece **Enviar por e-mail** para `config.js → legal.email`, com o texto pronto.
4. O adm vê e marca **Resolvida** ou **Descartar** em Meu perfil → **Indicadores** → Denúncias.

## Uso
```js
lugar.append(SDDenunciar.botao({ alvoTipo: "prestador", alvoId: uid, alvoNome: "Eletro Silva" }));
SDDenunciar.abrir({ alvoTipo: "avaliacao", alvoId: idDaAvaliacao, alvoNome: "Avaliação de …" });
```
Motivos e textos: topo de `denunciar.js` (as chaves são as mesmas de `firebase/denuncias.js`).

## Situação
✅ pronto · 🟠 pronto, falta teste real

- 🟠 Testado com banco falso (envio, motivo obrigatório, e-mail quando o banco recusa, lista do adm). **v0.9.7:** "Você já denunciou isto" e limite de 5 por dia com aviso próprio; resolver na aba **Segurança** do adm. Regras na área 95 — falta testar no site real.
