# Missão 6 — Segurança dos Mini Experts e IA

## Implementado

- Cada conversa exige autenticação verificada, App Check, entitlement ativo e acesso à mentoria vinculada.
- Conversas e progresso ficam em subcoleções do próprio UID; regras bloqueiam escrita direta do navegador.
- Rascunhos, treinamento e versões publicadas permanecem em caminhos administrativos privados.
- A resposta usa somente entradas com `approved == true` da versão publicada.
- Perguntas sensíveis e padrões de prompt injection são bloqueados antes da recuperação.
- Não existem ferramentas, chamadas externas ou ações administrativas disponíveis ao mecanismo determinístico atual.
- Há limite distribuído de 20 mensagens por minuto e orçamento diário de 200 mensagens/160.000 caracteres por usuário e especialista.
- `expertUsage` registra consumo agregado; `expertAudit` registra resultado, motivo e tamanhos, sem armazenar tokens ou credenciais.
- Publicação e restauração exigem administrador com MFA, reautenticação recente e App Check.

## Limites da arquitetura atual

O mecanismo atual é determinístico e baseado em busca lexical. A proteção foi preparada para uma futura evolução generativa, mas não declara que exista um agente autônomo, ferramentas ou cobrança real por tokens. Se um provedor generativo for adicionado, deverá herdar entitlement, orçamento, filtros, isolamento e auditoria antes de ser ativado.
