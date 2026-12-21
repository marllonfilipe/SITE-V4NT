# Proteção contra abuso e ataques

## Diagnóstico da Missão 05

As operações financeiras, Mini Experts e administração já exigiam App Check e sessão autenticada, mas a validação de sessão não exigia App Check, limites estavam espalhados em funções diferentes e mensagens/pedidos de mentoria podiam ser gravados diretamente pelo cliente. Upload administrativo também não tinha uma autorização de operação separada. Login e recuperação de senha usam Firebase Auth, cujo controle de abuso do provedor permanece externo ao repositório.

## Controles implementados

- `validateMarketplaceSession` passou a exigir App Check.
- `enforceOperationRate` grava contadores transacionais no Firestore e funciona entre instâncias concorrentes:
  - administração: 30 operações por minuto;
  - upload administrativo: 10 autorizações por hora;
  - mensagens de mentor: 30 por hora;
  - solicitações de encontro: 5 por dia;
  - checkout: 5 por cinco minutos, mantido na política da Missão 3;
  - chat Mini Expert: 20 por minuto, mantido na política existente.
- Mensagens e pedidos de mentor agora só entram via Cloud Functions com App Check, autenticação, validação de acesso e limite; a escrita direta pelo cliente foi fechada nas regras.
- Upload de Mini Expert exige autorização callable com App Check antes da gravação na quarentena e continua sujeito à inspeção antimalware da Missão 4.
- Administração usa MFA, reautenticação recente, token revogado validado e limite transacional por UID.
- Login, cadastro e recuperação de senha receberam backoff de interface em `sessionStorage`; o Firebase Auth continua responsável pelos limites server-side, bloqueios e proteção contra enumeração em produção.
- Preços, cupons e direitos continuam exclusivamente no backend; tentativas de cupom seguem o limite de checkout e não há endpoint público de cotação que possa ser usado para enumerar descontos.

## Evidências

- `npm --prefix functions test`: políticas de pagamento, upload e segurança.
- `npm run test:firestore-rules`: gravações diretas de mentor foram bloqueadas pelas regras.
- `npm run test:storage-rules`: autorização real do Storage Emulator.
- `npm run verify:homologation`: regressão e builds.

## Limites externos

App Check precisa estar em enforcement no projeto Firebase para Auth, Firestore, Storage e Functions depois da fase de observação. Firebase Auth aplica seus próprios limites de login/recuperação fora deste código. A equipe deve monitorar App Check, Auth, Functions, Storage e Firestore, configurar alertas de custo e testar carga controlada; não se deve interpretar o backoff de navegador como proteção suficiente contra um atacante que ignore o frontend.
