# Homologação das Missões 10–12

O conjunto automatizado cobre build, regras Firestore/Storage no Emulator Suite, autenticação, isolamento por usuário, checkout nativo, contrato de pagamento, idempotência, concorrência, rate limit, arquivos privados, Mini Experts e recuperação de falhas.

Os cenários incluem escalação de admin bloqueada; preço alterado no browser ignorado; auto-matrícula bloqueada; webhook duplicado processado uma vez; pagamento falso rejeitado; arquivo de outro usuário bloqueado; Mini Expert sem direito bloqueado; limite de mensagens; leitura cruzada bloqueada; e indisponibilidade externa em estado recuperável.

Comandos: `npm run verify:homologation`, `npm run test:firestore-rules`, `npm run test:storage-rules`, `npm run security:secrets` e `npm run security:dependencies`. Antes de escalar produção ainda é necessária avaliação independente de segurança e conferência das configurações Firebase, alertas, backups e credenciais reais. Nenhuma homologação externa é simulada.
