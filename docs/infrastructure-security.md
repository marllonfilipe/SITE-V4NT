# Missão 7 — segredos e infraestrutura

## Implementado no repositório

- Segredos de Mercado Pago, Resend, WhatsApp e scanner usam `defineSecret` e não ficam no frontend.
- `functions/runtime-config.example` contém somente nomes de segredos e placeholders.
- O runtime público não contém mais a conta local de teste nem hash de senha.
- `.firebaserc.example` separa `development`, `staging` e `production`; o deploy deve escolher o projeto explicitamente.
- O workflow `.github/workflows/marketplace-security.yml` usa `contents: read`, executa testes, auditoria de segredos e auditoria de dependências sem publicar automaticamente.
- `scripts/audit-secrets.mjs` verifica arquivos rastreados em busca de chaves privadas e tokens conhecidos.
- Firestore, Storage e Cloud Functions continuam com negação por padrão e acesso privilegiado somente pelo backend.

## Ativação obrigatória por ambiente

1. Configure cada projeto Firebase separadamente com `firebase use development`, `firebase use staging` ou `firebase use production`.
2. Grave os valores com `firebase functions:secrets:set` no projeto selecionado; nunca em arquivos públicos ou variáveis do navegador.
3. Use contas de serviço distintas e o menor papel IAM possível para deploy e execução.
4. Ative Secret Scanning e Push Protection no GitHub, exija revisão de pull request, proteja `master` e limite quem pode publicar.
5. Faça rotação de qualquer credencial que tenha sido usada fora do Secret Manager.

Essas configurações de conta, IAM, GitHub e Secret Manager não podem ser comprovadas apenas pelo repositório. O código e o workflow estão preparados, mas a ativação externa precisa ser conferida nos respectivos painéis.
