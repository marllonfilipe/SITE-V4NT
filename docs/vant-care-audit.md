# Auditoria inicial — VANT Care

## Componentes reutilizados

- Firebase Authentication e sessão com e-mail verificado, App Check, MFA administrativo e reautenticação recente: `functions/domains/security.js` e `public/marketplace/integrations/firebase-adapter.js`.
- Firestore como fonte oficial de usuários, `users/{uid}/orders`, assinaturas, matrículas, `paymentEvents` e `auditLogs`: `firestore.rules`, `functions/index.js`.
- Mercado Pago já integrado em `processMarketplacePayment`, `processMarketplaceSubscription`, cancelamento e webhook assinado; o VANT Care não cria outro cliente de pagamentos.
- Automação de notificações existente em `automationEvents`/`functions/domains/automations.js`.
- Mentor IA e Mentor ao vivo existentes em `public/marketplace/features/membership.js`, com isolamento por usuário no backend.
- Painel administrativo único em `public/marketplace/features/admin.js`, com navegação `admDraw()` e estado administrativo persistido por `saveMarketplaceAdminState`.
- Auditoria central backend-only em `auditLogs`, criada na Missão 10.

## Lacunas encontradas

Não havia domínio de suporte com protocolos, mensagens de chamados, handoff humano, reembolsos ou fila administrativa. Também não havia abstração de provedor generativo para atendimento contextual.

## Decisão arquitetural

O VANT Care será uma extensão do mesmo Marketplace e do mesmo painel. Serão adicionados somente os domínios `support.js` (backend), uma camada cliente `care.js`, métodos no adaptador Firebase, regras específicas e documentação/testes. A IA será fail-closed: quando o endpoint generativo seguro não estiver configurado, nenhum texto de IA será inventado e o caso poderá ser transferido para atendimento humano.
