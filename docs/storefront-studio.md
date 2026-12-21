# Missão 7 — Storefront Studio e Experience Intelligence

## Matriz de capacidades

| Capacidade | Estado | Implementação |
| --- | --- | --- |
| Experience Tracking | Implementado | Eventos validados por Cloud Function, App Check, rate limit, sessão e tenant. |
| Experience Analytics | Implementado | Dashboard administrativo com período, funil, páginas, produtos e oportunidades observadas. |
| Evidência e confiança | Implementado | O Studio identifica a fonte como `observed`; ausência de dados não vira número zero inventado nem recomendação afirmativa. |
| Isolamento e governança | Implementado | Eventos são backend-only no Firestore; leitura do dashboard exige administrador com MFA e reautenticação recente. |
| Theme Engine, editor visual e publicação | Ausente | Não foi criado outro page builder; aguarda o contrato oficial do Storefront Studio/Core. |
| Testes A/B e feature flags | Ausente | Não há mecanismo existente comprovado no repositório; não foi simulada significância ou conversão. |
| CRM/Customer 360 e Recommendation Engine | Externo | O Marketplace não possui esses serviços; nenhuma base paralela foi criada. |

## Eventos

O coletor aceita somente tipos fechados: navegação, produto, busca, filtros, CTA, carrinho, checkout, compra, Mentor IA e mentor ao vivo. O navegador envia somente campos limitados; a função grava o evento com `tenantId`, `sessionId`, usuário quando autenticado, página, componente, entidade e timestamp. A regra do Firestore impede gravação ou leitura direta pelo cliente.

## Studio

O botão `Experiência` reutiliza o shell administrativo já existente e apresenta apenas agregações retornadas pelo backend. O funil diferencia eventos observados de hipóteses e mostra uma oportunidade somente quando existe evidência no período selecionado. Não há publicação automática, alteração de código de produção ou dados fictícios.

## Pendências externas

Para completar o escopo integral da missão, ainda são necessários os contratos oficiais do Stormfront/Core, Theme Engine, editor, versionamento, preview, publicação, rollback, CRM, Recommendation Engine e sistema de experimentos. Sem esses contratos, não é seguro inventar endpoints ou afirmar integração funcional.
