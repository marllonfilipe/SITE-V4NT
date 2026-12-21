# Observabilidade, auditoria e resposta operacional

As operações sensíveis escrevem em `auditLogs/{logId}` somente pelo backend. Cada evento possui `actorUid`, `actorRole`, `organizationId`, `action`, `resource`, `result`, `timestamp` e `metadata`. Falhas de pagamento, bloqueios de segurança, indisponibilidade de integração e falhas de automação também geram `operationalAlerts/{alertId}`.

O registrador limita tamanho, profundidade e quantidade de campos e remove chaves que possam conter senha, token, segredo, autorização, cookie, CVV, cartão, CPF, documento ou chave privada. Nunca registrar payloads de cartão, tokens de provedor, senhas ou dados pessoais desnecessários.

Os eventos cobrem mudanças administrativas, publicação/restauração de Mini Experts, pagamentos, concessões/revogações de matrícula, automações e bloqueios de segurança. O Firebase deve exportar logs estruturados para Cloud Logging e a equipe deve criar alertas no Cloud Monitoring para erros de Functions, falhas de webhook, bloqueios, latência, fila e custo. A ativação depende do projeto de produção e não é declarada como concluída por este repositório.
