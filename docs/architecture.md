# Arquitetura do site e do Marketplace

## Fronteiras do projeto

- `app/`: site institucional e VANT Academy em React/Vinext.
- `public/images/`: ativos estáticos do site, separados por área.
- `public/marketplace.html`: entrada estável do Marketplace. O caminho não deve ser alterado sem migração explícita.
- `public/marketplace/`: módulos de navegador do Marketplace, organizados por responsabilidade.
- `functions/`: backend confiável para pagamentos, assinaturas, direitos de acesso e Mini Experts.
- `firebase/`, `firestore.rules`, `storage.rules` e `firestore.indexes.json`: dados iniciais e políticas do Firebase.
- `scripts/`: build estático, prévia e validação dos contratos de estrutura.
- `tests/`: regressão do site renderizado e contratos funcionais/de segurança do Marketplace.

## Marketplace

```text
public/
├── marketplace.html
└── marketplace/
    ├── config/
    │   ├── runtime-config.js
    │   └── runtime-config.example.js
    ├── core/
    │   ├── data.js
    │   ├── catalog.js
    │   └── shell.js
    ├── integrations/
    │   ├── firebase-adapter.js
    │   └── payment.js
    ├── intelligence/
    │   └── vant-intelligence.js
    └── features/
        ├── membership.js
        ├── experience.js
        ├── experts.js
        └── admin.js
```

Os arquivos continuam sendo scripts de navegador clássicos e mantêm seus contratos globais existentes. A organização física não altera a lógica. A ordem declarada em `marketplace.html` é um contrato e é verificada automaticamente antes de cada build.

## Conexão entre site e Marketplace

`app/academy/paths.ts` é a fonte única do caminho de entrada usado por Header, Academy, soluções e login. O destino estável permanece `/marketplace.html`, compatível com desenvolvimento local, Netlify, Firebase Hosting e exportação estática.

## Homologação

Execute:

```bash
npm run verify:homologation
```

Essa verificação cobre estrutura, referências, segurança estática, lint, build, renderização, Marketplace, backend e exportação usada pelos provedores de hospedagem. O build de produção também executa a validação estrutural automaticamente e falha antes da publicação quando um arquivo ou contrato obrigatório está inconsistente.
