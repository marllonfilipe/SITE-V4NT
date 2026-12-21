# Backup, recuperação e continuidade

[`continuity-policy.json`](../ops/backup/continuity-policy.json) define retenção de 35 dias, RPO de 60 minutos e RTO de 240 minutos para Firestore e Storage. A estratégia é exportação agendada do Firestore para bucket versionado/protegido e versionamento/lifecycle para objetos do Storage.

O runbook congela escritas privilegiadas, preserva evidências, restaura em ambiente isolado, recupera versões do Storage, reconcilia `paymentEvents` e `orders` com Mercado Pago em sete dias, executa testes de autenticação/regras/acesso/checkout e só então retoma escritas. As evidências exigidas são `backupManifest`, `restoreEvidence` e `reconciliationReport`, com teste mensal.

Este repositório valida a política e o procedimento; não simula nem declara export, restore ou bucket de produção executado. Durante indisponibilidade externa, o checkout fica recuperável e não libera acesso por confirmação do navegador; após retorno, webhooks idempotentes e consulta direta ao provedor devem ser reconciliados.
