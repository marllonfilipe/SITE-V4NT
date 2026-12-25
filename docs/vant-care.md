# VANT Care

O VANT Care é uma extensão do Marketplace para suporte, atendimento humano e Financial Care. Ele reutiliza a autenticação Firebase, pedidos/assinaturas do Firestore, Mercado Pago, `automationEvents`, auditoria central e o painel administrativo existente.

## Domínio

- `supportTickets/{ticketId}`: protocolo, cliente, categoria, pedido/assinatura, prioridade, status, responsável e resumo.
- `supportTickets/{ticketId}/messages/{messageId}`: histórico integral, com `internal` protegido por regra administrativa.
- `refundRequests/{refundId}`: solicitação ligada ao pedido e ao `providerPaymentId`; o cliente nunca altera status financeiro.
- `supportKnowledge/{knowledgeId}`: base ativa consultada somente pelo backend.

O cliente abre e acompanha chamados, conversa com a IA quando configurada, solicita transferência humana e registra reembolsos. A equipe utiliza a mesma área administrativa para fila, mensagens, notas internas e decisões financeiras.

## IA e reembolso

O agente usa um endpoint generativo configurado por `VANT_CARE_AI_URL` e `VANT_CARE_AI_TOKEN`. O backend fornece somente contexto autorizado e uma lista fechada de ferramentas. Sem endpoint seguro, não há resposta inventada: o chamado fica disponível para handoff humano.

Reembolsos são sempre separados de cancelamento de assinatura. O cliente apenas solicita; o administrador aprova ou recusa; a execução chama o Mercado Pago pelo backend com `X-Idempotency-Key`, valida estado, registra auditoria e só confirma depois da resposta do provedor.

## Configuração externa pendente

Definir os dois segredos no Secret Manager, cadastrar a base de conhecimento aprovada e validar os templates de e-mail/WhatsApp já usados por `automationEvents`. A configuração de provedor generativo, credenciais Mercado Pago, regras de atendimento e avaliação legal de reembolso não é simulada por este repositório.
