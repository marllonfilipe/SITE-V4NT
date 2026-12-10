# V4NT Marketplace — relatório de implementação

Validado em 10 de dezembro de 2026 na branch `master` do repositório exclusivo `marllonfilipe/SITE-V4NT`.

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

## Evolução — VANT Pass e mentoria ao vivo

- nova aba premium de assinaturas com planos Start, Pro e Business, prévia e biblioteca de cursos liberada conforme o plano;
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

## Evidências de validação

- `npm test`: 16/16 testes após build completo, incluindo 12 contratos específicos do Marketplace;
- `functions/npm test`: 5/5 testes de preço autoritativo, App Check, rate limit, idempotência, webhook, ciclo de assinatura seguro e não persistência de dados de cartão;
- `npm run build:static`: exportação estática concluída e rotas públicas pré-renderizadas;
- `npm run lint`: zero erros; 15 avisos preexistentes de imagens permanecem fora do escopo Marketplace;
- `npm audit --omit=dev`: zero vulnerabilidades em dependências de produção do site;
- `functions/npm audit --omit=dev`: zero vulnerabilidades no backend;
- emuladores oficiais: regras atualizadas de Firestore e Storage compilaram e os dois serviços iniciaram com sucesso;
- navegador: cadastro local, catálogo, múltiplos chats do Mentor IA, bloqueio de CPF e checkout premium foram exercitados;
- navegador: assinatura Pro liberou seis mentorias; chat humano, agendamento, consumo de crédito e persistência após recarga foram exercitados sem duplicar dados;
- navegador: o modo seguro mostrou checkout incorporado, resumo, preço server-side e aviso de Public Key ausente sem simular provedor.

O audit completo do repositório ainda aponta avisos na ferramenta compartilhada de desenvolvimento Vinext/RSC. Ela não é publicada no export estático e a auditoria de produção está limpa. A atualização dessa ferramenta foi mantida fora deste trabalho para não alterar a VANT Platform nem a tarefa anterior.

## Pendências externas honestas

Para cobrar e enviar mensagens de verdade ainda são indispensáveis: projetos Firebase, domínio definitivo, Public Key/Access Token/Webhook Secret do Mercado Pago, site key do App Check, conta Google habilitada, domínio/remetente Resend, credenciais/template Meta e homologação de compra e assinatura com contas de teste. Também é necessário definir a operação da equipe que responderá conversas, confirmará horários e tratará renovação, cancelamento e inadimplência. O roteiro completo está em `docs/production-activation.md`.

Sem essas credenciais não há cobrança real, login Google real, envio real ou homologação. O código fica preparado; a ativação depende das contas externas do proprietário.

## Conta local de avaliação

- usuário: `Marllon Filipe`;
- e-mail: `marllonfilipe@t3ck.com.br`;
- senha: `123456`;
- papel: aluno, sem acesso administrativo.

Esta credencial é intencionalmente pública e serve somente à avaliação local. Cada navegador mantém seu próprio progresso; ela não cria usuário no Firebase nem concede acesso a dados compartilhados ou de produção. No código executável fica apenas o verificador PBKDF2 com salt, nunca a senha em texto puro.
