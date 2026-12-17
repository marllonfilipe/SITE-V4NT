# Segurança e integridade do Firestore

## Escopo da Missão 02

O Marketplace usa negação por padrão e separa dados de experiência, que podem ser gravados pelo usuário, de dados que concedem acesso ou alteram valores financeiros. Preço, pedido, pagamento, matrícula, assinatura, entitlement e publicação são gravados exclusivamente pelo Admin SDK nas Cloud Functions. Até mesmo o navegador de um administrador precisa chamar uma função autenticada, com e-mail verificado, MFA, token não revogado, reautenticação recente e App Check.

## Fronteiras de escrita

- `catalog`, `coupons`, `products`, `subscriptionPlans` e `miniExpertPlans`: leitura pública somente quando ativa/publicada; nenhuma escrita pelo cliente.
- `orders`, `users/{uid}/orders`, `users/{uid}/enrollments`, `users/{uid}/subscriptions`, `users/{uid}/expertEntitlements`, `subscriptionIndex`, `automationEvents`, `checkoutAttempts`, `checkoutLocks`, `paymentEvents`, `webhookEvents` e `rateLimits`: nenhuma escrita pelo cliente.
- `marketplaceAdmin`, rascunhos, versões e treinamento de Mini Experts: leitura administrativa delimitada; gravação somente por funções privilegiadas.
- Perfil, preferências, progresso, mensagens e pedidos de mentoria: isolamento por UID, listas de campos permitidos, tipos, limites, timestamps e transições específicas.
- Qualquer caminho não declarado termina em `allow read, write: if false`.

Campos como `role`, `priceCents`, `paymentStatus`, `active`, `expiresAt`, `courseIds`, `entitlement` e `subscriptionStatus` não podem ser promovidos pelo usuário. Atualizações de perfil usam `diff().affectedKeys()` para impedir a inclusão silenciosa de campos privilegiados.

## Backend administrativo

As operações `saveMarketplaceAdminState`, `saveMiniExpertDraftAdmin` e `addMiniExpertTrainingMessage` validam novamente a sessão administrativa no servidor e limitam formato e tamanho antes de usar o Admin SDK. O estado visual compartilhado não é fonte de preço do checkout; o checkout lê as coleções financeiras autoritativas no servidor.

## Evidência reproduzível

Execute:

```text
npm run test:firestore-rules
```

O teste sobe o Firestore Emulator e verifica contas comuns, conta não verificada, administrador sem MFA, administrador com autenticação antiga e administrador reautenticado. Também tenta alterar catálogo/preço, injetar `role`, criar matrícula, ativar assinatura, gerar entitlement, forjar pedido, gravar em outro UID e ignorar o backend administrativo. O teste falha se qualquer ataque for aceito.

## Limites e ativação externa

Este repositório ainda não possui um modelo de organizações ou membros corporativos; portanto não existe escopo organizacional a autorizar. Quando esse modelo for criado, cada documento empresarial deverá carregar `organizationId` imutável e as regras deverão validar a associação por documento de membership, com testes de isolamento entre duas organizações.

O emulador valida as regras locais, mas não prova que elas estão publicadas no projeto Firebase de produção. A ativação exige publicar `firestore.rules` e as Cloud Functions no mesmo projeto, configurar App Check e MFA e repetir os cenários contra um projeto de homologação sem dados reais.
