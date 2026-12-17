# Checkout nativo e segurança de pagamentos

## Escopo da Missão 03

O checkout permanece dentro do Marketplace por meio dos Bricks do Mercado Pago. O navegador tokeniza cartão e CVV diretamente com o provedor; a VANT envia o token transitório para a Cloud Function e não persiste cartão, CVV, token ou documento do pagador nos registros de pedido, assinatura, tentativa ou evento.

## Preço e produto autoritativos

O navegador envia apenas os identificadores da compra. A Cloud Function relê catálogo, Mini Expert, cupom, order bump e plano no Firestore, confirma que estão publicados/ativos e calcula o total em centavos. O retorno do provedor só é aceito quando todos os itens abaixo conferem:

- status conhecido;
- moeda `BRL`;
- valor exato calculado no servidor;
- `external_reference` igual ao pedido;
- `metadata.order_id` igual ao pedido;
- `metadata.uid` igual ao usuário autenticado;
- identificador do pagamento compatível com o pedido já registrado.

Qualquer divergência move o pedido para revisão manual e não concede acesso.

## Idempotência e concorrência

Cada montagem do checkout gera um UUID v4, enviado como `attemptId`. Esse mesmo valor identifica o pedido e a chave `X-Idempotency-Key` no Mercado Pago. `checkoutAttempts` guarda o resultado seguro para repetição da chamada; `checkoutLocks` impede duas tentativas concorrentes para a mesma compra ou duas assinaturas simultâneas da mesma conta. O lease expira para permitir recuperação de falha, mas toda repetição usa a mesma chave no provedor e tem no máximo três reprocessamentos.

Tentativas recebem `purgeAt` de sete dias, locks de um dia e eventos de pagamento de noventa dias. O projeto Firebase deve habilitar políticas TTL nesses três grupos para que a minimização de dados seja efetiva; adicionar o campo sozinho não apaga documentos.

Se a função terminar depois de o provedor cobrar e antes de responder, a tentativa pode ser retomada com a mesma chave. Se já foi concluída, o servidor devolve o resultado gravado sem chamar o provedor novamente. Produtos já ativos e assinaturas vigentes também são recusados antes de uma nova cobrança.

## Webhooks e máquina de estados

O endpoint aceita somente `POST`, valida HMAC com comparação em tempo constante, exige `x-request-id`, rejeita timestamps fora da janela de dez minutos e consulta o recurso novamente na API do Mercado Pago. Cada mudança é reivindicada em transação em `paymentEvents`; chamadas duplicadas ou concorrentes não executam a concessão duas vezes.

A máquina de estados impede que um evento antigo `pending` rebaixe um pagamento `approved`. `refunded`, `charged_back` e `cancelled` revogam matrícula e Mini Expert apenas quando o acesso ainda aponta para o mesmo pedido. Assim, um estorno antigo não remove uma recompra posterior. Assinaturas canceladas, rejeitadas, estornadas ou contestadas expiram e zeram créditos.

## Evidências locais

- `npm --prefix functions test`: contrato de preço, UUID, fingerprint, validação integral do provedor, transições, estorno e sanitização da resposta.
- `npm run test:firestore-rules`: tentativa, lock e evento não podem ser forjados pelo cliente.
- `npm run verify:homologation`: aplicação, funções e artefato estático completos.

## Pendências externas obrigatórias

Os testes locais não efetuam cobrança real. Antes de produção é necessário publicar as funções e regras no projeto Firebase correto, configurar `MERCADO_PAGO_ACCESS_TOKEN`, `MERCADO_PAGO_WEBHOOK_SECRET`, URL pública do webhook, App Check e as políticas TTL por `purgeAt`, e homologar com credenciais de teste do Mercado Pago os cenários: cartão aprovado/recusado, Pix pendente/aprovado, repetição da mesma tentativa, duas requisições concorrentes, assinatura, falha temporária, webhook duplicado, assinatura cancelada, estorno e chargeback. Só após conferir o painel do provedor e o Firestore esses cenários podem ser declarados homologados.
