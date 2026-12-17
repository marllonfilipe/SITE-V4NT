# V4NT Marketplace — integração Firebase

O Marketplace possui dois modos explícitos. `local` mantém uma avaliação isolada no navegador. `firebase` ativa autenticação, dados remotos, App Check e o checkout real. Quando `firebase` é solicitado e o adaptador não está disponível, a aplicação falha de forma fechada; ela não volta silenciosamente ao modo local.

## Componentes entregues

- `public/marketplace/integrations/firebase-adapter.js`: Firebase Auth (e-mail/senha e Google popup), Firestore, Functions e App Check.
- `firestore.rules` e `storage.rules`: negação por padrão, isolamento por `uid`, matrícula protegida e administração por custom claim `admin`.
- `functions/index.js`: preço recalculado no servidor, pagamento e assinatura Mercado Pago, cancelamento nativo, webhook assinado, matrícula idempotente e fila de comunicação.
- `firebase/seed/marketplace.json` e `functions/seed.mjs`: catálogo, planos de assinatura, cupom e order bump iniciais.
- `firebase.json`: Functions Node 22, regras, índices, emuladores, Hosting e cabeçalhos defensivos.

## Modelo de autorização

O navegador pode alterar somente perfil, preferências, progresso, mensagens próprias e solicitações próprias de encontro. Pedidos, matrículas, assinaturas, preços, cupons, catálogo administrativo, respostas de mentor, webhooks e eventos de automação são gravados pelo backend ou por um usuário com custom claim `admin`. E-mail não concede papel administrativo.

Coleções principais:

- `catalog/{courseId}`: projeção publicada e preço autoritativo.
- `subscriptionPlans/{planId}`: preço, biblioteca e créditos do plano, com leitura pública somente para planos ativos e escrita exclusiva de administrador.
- `coupons/{code}` e `products/order-bump`: controles de preço somente do servidor/admin.
- `users/{uid}`: perfil; subcoleções `preferences`, `progress`, `orders`, `enrollments`, `subscriptions`, `mentorMessages` e `mentorRequests`.
- `orders/{orderId}`: pedido autoritativo, sem cartão, CVV, token ou documento do pagador.
- `subscriptionIndex/{providerId}`: índice backend-only para reconciliar renovação, pausa e cancelamento; não contém dados de cartão.
- `checkoutAttempts/{attemptId}` e `checkoutLocks/{lockId}`: idempotência do checkout e exclusão de tentativas concorrentes.
- `paymentEvents/{eventId}`: reivindicação transacional e idempotência dos eventos do provedor.
- `automationEvents/{eventId}`: fila limitada de e-mail/WhatsApp.

## Ativação

1. Crie projetos Firebase separados para desenvolvimento, homologação e produção.
2. Ative Auth por e-mail/senha e Google; cadastre os domínios autorizados.
3. Configure App Check com reCAPTCHA Enterprise e só então altere `appCheck.enabled` para `true`.
4. Injete a configuração pública conforme `public/marketplace/config/runtime-config.example.js`; nunca publique service accounts ou access tokens.
5. Defina os segredos com Firebase Secret Manager, habilite os tópicos `payment`, `subscription_preapproval` e `subscription_authorized_payment`, e publique regras, índices, Functions e Hosting.
6. Carregue o catálogo em desenvolvimento/homologação com `npm run seed` dentro de `functions`. Produção exige `--confirm-production`.
7. Atribua a custom claim `admin` por um procedimento server-side auditado e force a renovação do token do usuário.

Os IDs, chaves, domínios e credenciais externos não pertencem ao repositório. Sem eles o modo local permanece funcional, mas cobrança, Google real e comunicações externas não são simulados.
