# Missão 6 — auditoria Stormfront Web e autoatendimento

## Matriz de capacidade

| Capacidade | Estado no repositório | Ação desta missão |
| --- | --- | --- |
| Catálogo, busca, filtros, produto e checkout | Implementado no Marketplace | Mantido; o checkout real continua dependente do provedor configurado. |
| Conta, biblioteca, progresso, pedidos e recibos | Implementado | Mantido com leitura por UID e dados financeiros somente de leitura. |
| Mentoria IA e atendimento humano | Implementado | Mantido com acesso por entitlement/curso. |
| Preferências e comunicação | Implementado | Mantido com consentimento separado para WhatsApp. |
| Exportação e exclusão de dados | Adicionado | Solicitações autenticadas pelo backend, com rate limit e revisão de retenção. |
| Stormfront/Core APIs, frete, estoque e logística | Ausente no repositório | Não foi criado backend paralelo; aguarda contrato oficial do Core. |
| Troca, devolução e reembolso | Parcial | Não há operação externa comprovada; nenhum status é inventado no cliente. |

## Privacidade

`requestMarketplacePrivacy` recebe somente `export` ou `delete`, exige e-mail verificado, App Check, autenticação e limite de três solicitações por dia. O registro fica em `users/{uid}/privacyRequests` e não pode ser criado ou alterado pelo navegador. Exclusões passam por revisão de retenção porque pedidos, pagamentos e obrigações legais podem impedir apagamento imediato.

## Pendências externas

O repositório não contém contratos, credenciais ou SDKs de Stormfront/Core. Portanto, não foram simulados estoque, frete, rastreamento, devoluções, transportadoras ou documentos fiscais. Para ativar esses módulos é necessário fornecer os contratos oficiais, tenant/store IDs, escopos de autorização, webhooks e política de retenção.
