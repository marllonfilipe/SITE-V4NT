# V4NT Marketplace — relatório de implementação

Validado em 11 de dezembro de 2026 na branch `master` do repositório exclusivo `marllonfilipe/SITE-V4NT`.

O modo `local` permanece como avaliação isolada e sem cobrança. O modo `firebase` ativa a fundação de produção e falha de forma fechada se o adaptador seguro não estiver disponível. Nenhuma homologação externa é simulada.

## Missão 01 — Loja e vendas

- catálogo, busca, detalhe, prévia, preço, cupom e order bump preservados;
- Payment Brick do Mercado Pago incorporado à página, sem Checkout Pro ou redirecionamento para concluir a compra;
- cartão/CVV tokenizados pelo provedor; o servidor VANT não recebe nem persiste esses dados brutos;
- Pix, código copia-e-cola e resultado exibidos no próprio Marketplace; boleto pode abrir apenas o documento HTTPS do provedor;
- preço, cupom e adicional recalculados na Cloud Function, nunca confiados ao navegador;
- limite de tentativas, idempotência, moeda BRL, webhook HMAC, conferência de valor e matrícula somente para `approved`;
- checkout redesenhado com acabamento premium, hierarquia visual mais clara e sem rótulos de demonstração na interface.

## Missão 02 — Aluno e identidade

- Firebase Auth preparado para e-mail/senha e Google por popup;
- sessão restrita à aba, dados isolados por `uid` e perfil sem papel administrativo gravável;
- biblioteca, progresso, pedidos e matrículas separados em subcoleções protegidas;
- perfil inclui WhatsApp com DDI e consentimento transacional revogável;
- regras impedem que o aluno crie pedido, matrícula ou acesso pago;
- modo local mantém PBKDF2, isolamento por conta e ausência de credenciais expostas na tela.

## Missão 03 — Dados, administração e segurança

- regras Firestore e Storage com negação por padrão;
- administrador validado por custom claim assinada `admin`, nunca por e-mail do navegador;
- catálogo/cupom/order bump iniciais e carregador protegido contra seed acidental em produção;
- projetos Firebase previstos para desenvolvimento, homologação e produção;
- App Check reCAPTCHA Enterprise na função de pagamento;
- CSP sem scripts inline, HSTS, `nosniff`, proteção de enquadramento, política de permissões e configuração sem cache;
- segredos reservados ao Firebase Secret Manager; arquivos públicos contêm somente campos de configuração pública vazios.

## Missão 04 — Inteligência e automação

- núcleo VANT determinístico, local e sem provedor: ranqueia o catálogo, recomenda plano e calcula Revenue Score;
- Mentor IA redesenhado como chat completo, com múltiplas conversas persistentes, histórico, contexto por mentoria/aula, respostas contextualizadas, atalhos de aplicação e acesso direto ao mentor humano;
- perguntas são limitadas, limpas e bloqueadas quando contêm CPF, cartão, senha, token ou chave de API;
- nenhuma chamada externa existe no núcleo de inteligência;
- matrícula aprovada gera evento idempotente de comunicação;
- e-mail via Resend e WhatsApp via Meta Cloud API estão implementados com retentativa limitada;
- WhatsApp exige consentimento e telefone válido; credenciais, remetente, template e domínio ainda precisam ser ativados fora do repositório.

## Evolução — assinaturas VANT Academy e mentoria ao vivo

- aba premium de assinaturas com planos oficiais Essential, Professional, Corporate e Elite, com cobrança por usuário/mês e biblioteca comercial;
- administrador pode incluir ou remover cursos de cada plano; a seleção pública e o backend de cobrança leem a mesma configuração autoritativa;
- acesso a curso e arquivo protegido por compra individual ou assinatura ativa, tanto no Firestore quanto no Storage;
- cobrança recorrente nativa e incorporada com Mercado Pago, sem Checkout Pro e sem redirecionamento;
- plano, preço, cursos e créditos definidos exclusivamente no backend;
- expiração aplicada nas regras de banco e arquivos, renovação e cancelamento sincronizados por webhook assinado;
- cancelamento chama o provedor e só remove o acesso após confirmação;
- chat humano separado por mentoria, liberado tanto por compra avulsa quanto por assinatura e exibido com cadeado quando não há acesso;
- conversas bloqueiam dados sensíveis, persistem isoladas por aluno e mantêm o autor protegido pelas regras;
- solicitação de encontro por data, período e assunto, com consumo de crédito ao vivo e estados controlados;
- navegador recebe somente o resultado sanitizado; cartão, CVV, token, documento e método de pagamento não são persistidos no Marketplace;
- layout, navegação, cores, tipografia, cartões e comportamento responsivo seguem o design existente.

## Evolução — Mini Experts

- catálogo de especialistas vinculados a mentorias reais, com compra individual ou pacote de mentoria e especialista;
- preço, tipo de produto e curso vinculado recalculados no backend; acesso só é criado depois da confirmação `approved` do Mercado Pago;
- ambiente do aluno com chat, meta, diagnóstico, plano de ação, métricas e progresso isolados por `uid` e especialista;
- inteligência determinística sem provedor externo, limitada à versão publicada e à base de conhecimento aprovada pela VANT;
- bloqueio de CPF, cartão, credenciais, token e chave de API antes de processar a conversa;
- estúdio administrativo com rascunho, treinamento, consolidação e aprovação manual de conhecimento, comportamento, laboratório, materiais, publicação, restauração e histórico de versões;
- rascunhos, treinamento, materiais privados e versões ficam inacessíveis ao aluno pelas regras, independentemente da interface;
- upload administrativo limitado por tipo e tamanho; download do material exige direito ao especialista e acesso ao curso relacionado;
- seed com Pipeline Strategist, Outbound Copilot e CRM Architect, cada um ligado a uma mentoria do catálogo;
- layout refinado com a mesma linguagem visual do Marketplace, hierarquia uniforme e validação sem estouro horizontal entre 320 e 1920 px.

## Evolução — posicionamento e planos oficiais

- a Academy foi posicionada como plataforma de desenvolvimento comercial para profissionais e empresas, focada em competências de vendas e marketing por meio de cursos, trilhas e inteligência artificial;
- a página existente foi preservada e recebeu a seção de planos Academy depois das áreas de capacitação e a seção de planos Mini Experts depois dos especialistas por jornada;
- planos Academy oficiais: Essential `R$ 229`, Professional `R$ 329`, Corporate `R$ 449` e Elite `R$ 699`, todos por usuário/mês;
- planos Mini Experts oficiais: Start `R$ 297`, Pro `R$ 497` e Business `R$ 897` por mês;
- Professional é apresentado como recomendado e Elite como premium, mantendo a hierarquia visual VANT;
- os CTAs da Academy abrem `marketplace.html#assinaturas`; os CTAs de Mini Experts abrem `marketplace.html#mini-experts` e direcionam ao catálogo existente;
- frontend, preço autoritativo das assinaturas Academy, seed, adaptador local e administração usam os mesmos quatro identificadores oficiais;
- o seed também registra os três pacotes Mini Experts para ativação futura no Firebase;
- scripts estáticos do Marketplace receberam versionamento de URL para impedir que arquivos antigos em cache quebrem login ou navegação após uma publicação.

## Evidências de validação

- `npm test`: 19/19 testes após build completo, incluindo planos oficiais, ordem das seções, Mini Experts, inteligência aprovada, rotas, segurança e integração do Marketplace;
- `functions/npm test`: 7/7 testes de preço autoritativo, App Check, rate limit, idempotência, webhook, ciclo de assinatura, Mini Experts e não persistência de dados de cartão;
- `npm run build:static`: exportação estática concluída e rotas públicas pré-renderizadas;
- `npm run lint`: zero erros; 15 avisos preexistentes de imagens permanecem fora do escopo Marketplace;
- `npm audit --omit=dev`: zero vulnerabilidades em dependências de produção do site;
- `functions/npm audit --omit=dev`: zero vulnerabilidades no backend;
- emuladores oficiais: regras atualizadas de Firestore e Storage compilaram e os dois serviços iniciaram com sucesso;
- navegador: cadastro local, catálogo, múltiplos chats do Mentor IA, bloqueio de CPF e checkout premium foram exercitados;
- navegador: assinatura Pro liberou seis mentorias; chat humano, agendamento, consumo de crédito e persistência após recarga foram exercitados sem duplicar dados;
- navegador: o modo seguro mostrou checkout incorporado, resumo, preço server-side e aviso de Public Key ausente sem simular provedor.
- navegador: catálogo, detalhe e checkout de Mini Expert foram exercitados em 320, 360, 480, 760, 1024, 1366 e 1920 px, sem estouro horizontal; console recarregado sem novas falhas.
- navegador: a página da Academy exibiu a nova copy, os quatro planos e os três pacotes na ordem prevista; o login local abriu `#assinaturas` e os CTAs de pacotes abriram o catálogo de Mini Experts.

O audit completo do repositório ainda aponta avisos na ferramenta compartilhada de desenvolvimento Vinext/RSC. Ela não é publicada no export estático e a auditoria de produção está limpa. A atualização dessa ferramenta foi mantida fora deste trabalho para não alterar a VANT Platform nem a tarefa anterior.

## Pendências externas honestas

Para cobrar e enviar mensagens de verdade ainda são indispensáveis: projetos Firebase, domínio definitivo, Public Key/Access Token/Webhook Secret do Mercado Pago, site key do App Check, conta Google habilitada, domínio/remetente Resend, credenciais/template Meta e homologação de compra e assinatura com contas de teste. O seed de Mini Experts, as regras e as funções também precisam ser publicados no projeto Firebase correto. Materiais enviados são protegidos e catalogados, mas sua extração automática para a base aprovada ainda não existe; a aprovação do conhecimento permanece manual. Também é necessário definir a operação da equipe que responderá conversas, confirmará horários e tratará renovação, cancelamento e inadimplência. O roteiro completo está em `docs/production-activation.md`.

A assinatura recorrente dos pacotes Start, Pro e Business de Mini Experts ainda não foi conectada ao provedor. Para não simular uma contratação inexistente, os CTAs levam ao catálogo para escolha dos especialistas; o backend atual continua cobrando apenas Mini Expert individual ou pacote de mentoria + especialista. A ativação dos pacotes mensais exige definir seleção, troca, limites de uso, usuários autorizados, direitos do Elite e ciclo de renovação no backend.

Sem essas credenciais não há cobrança real, login Google real, envio real ou homologação. O código fica preparado; a ativação depende das contas externas do proprietário.

## Conta local de avaliação

- usuário: `Marllon Filipe`;
- e-mail: `marllonfilipe@t3ck.com.br`;
- senha: `123456`;
- papel: aluno, sem acesso administrativo.

Esta credencial é intencionalmente pública e serve somente à avaliação local. Cada navegador mantém seu próprio progresso; ela não cria usuário no Firebase nem concede acesso a dados compartilhados ou de produção. No código executável fica apenas o verificador PBKDF2 com salt, nunca a senha em texto puro.

## Backend das funções administrativas

Callables exclusivas de administrador (`requireAdmin`, App Check, auditoria) em `functions/domains/admin-ops.js`:

| Função | Uso no painel |
| --- | --- |
| `listMentorRequestsAdmin` / `updateMentorRequestAdmin` | Mentor ao vivo → Agendamentos (lista, detalhes e status) |
| `listMentorMessagesAdmin` / `replyMentorMessageAdmin` | Mentor ao vivo → chat por aluno e resposta do mentor |
| `updateSupportTicketAdmin` | Atendimento: assumir, resolver, fechar chat, status e responsável |

`saveMarketplaceAdminState` passou a persistir também `couponsList` (lista de cupons) e `bumpsList` (adicionais). No modo local o painel continua funcionando com o armazenamento do navegador.

## Sincronização Admin → Aluno, Provedor de IA Externo e Backend Complementar

- **Sincronização automática (`functions/domains/catalog-sync.js`):** ao salvar via `saveMarketplaceAdminState`, o backend espelha `catalog/*`, `subscriptionPlans/*`, `coupons/*` e `products/order-bump`. O aluno carrega `catalog/*` e `products/order-bump` via `loadPublicCatalog()` e valida cupons pelo callable `validateCheckoutCoupon`.
- **Provedor de IA externo (`functions/domains/ai-provider.js`):** `chatAiTutor` (Mentor IA), `chatMiniExpert` e `previewMiniExpert` aceitam provedor externo HTTPS configurado via Firebase Secret Manager (`VANT_AI_PROVIDER_URL` e `VANT_AI_PROVIDER_TOKEN`, além de `VANT_CARE_AI_URL` / `VANT_CARE_AI_TOKEN` no VANT Care). Payload enviado: `{ channel, system, messages, context }`. Resposta aceita: `{ text | reply | output | choices[0].message.content, sources?, model? }`. Sem URL configurada, cai automaticamente no fallback interno.
- **Consultoria, Portal do Criador e Liberação Manual:** callables `createConsultancyRequest`, `listConsultancyRequests`, `updateConsultancyRequest`, `submitCreatorExpert`, `listCreatorExperts`, `reviewCreatorExpert` e `grantCourseAccessAdmin`.
