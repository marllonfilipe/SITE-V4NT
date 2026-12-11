# Segurança do V4NT Marketplace

## Fronteira de pagamento

O checkout usa o Payment Brick incorporado à página. O provedor tokeniza cartão e CVV; o frontend envia à Cloud Function apenas o token efêmero e os campos necessários. A função ignora totais vindos do navegador, lê preço/cupom/order bump no Firestore, cria uma chave idempotente e libera matrícula somente para pagamento `approved`. O pedido persistido não contém token, cartão, CVV nem CPF. O resultado devolvido ao navegador também passa por uma lista fechada de campos permitidos.

Pix e boleto também nascem dentro do Brick. QR Code, código copia-e-cola e resultado aparecem na própria página. Um boleto pode exigir a abertura do documento HTTPS hospedado pelo Mercado Pago, mas a compra não usa Checkout Pro nem redireciona o usuário para concluir o fluxo.

As assinaturas usam o mesmo princípio: o plano, preço, biblioteca e créditos são definidos no servidor; o token do cartão existe apenas durante a chamada ao Mercado Pago e é removido da memória do formulário logo depois. O Firestore recebe somente identificadores do provedor, plano, estado, cursos liberados, créditos e datas operacionais. O aluno não pode criar ou alterar sua própria assinatura. A composição de cada biblioteca só pode ser administrada por conta com `admin` assinado, e a Cloud Function valida novamente a configuração antes de cobrar.

## Controles aplicados

- autenticação Firebase e sessão limitada à aba;
- papel administrativo via custom claim assinada;
- App Check obrigatório na função de pagamento;
- limite de cinco tentativas de checkout por cinco minutos e por usuário;
- preço recalculado no servidor e moeda fixada em BRL;
- webhook HMAC com janela temporal, comparação constante e consulta do pagamento direto ao provedor;
- validação de valor/moeda antes da matrícula;
- idempotência em pagamento, webhook, matrícula e evento de comunicação;
- assinatura recorrente com plano e valor autoritativos no servidor;
- expiração obrigatória no Firestore e Storage, independente da interface do aluno;
- renovação, pausa e cancelamento reconciliados por webhooks assinados; cancelamento nativo confirmado pelo provedor;
- conversas de mentoria com autor forçado pelo servidor/regras: o aluno nunca pode se declarar mentor;
- Mentor ao vivo liberado por matrícula individual ou assinatura válida e bloqueado por padrão para contas sem acesso;
- histórico do Mentor IA limitado em quantidade e tamanho por conta, com filtro de dados pessoais e financeiros antes da resposta;
- solicitações de encontro com estado inicial obrigatório `requested`; somente administrador pode confirmar, concluir ou cancelar;
- Firestore/Storage com negação por padrão, biblioteca liberada por compra ou assinatura ativa e limites de campos/tamanho;
- CSP, HSTS, proteção de enquadramento, isolamento de origem, política de permissões, `nosniff` e bloqueio de cache para os módulos do Marketplace;
- núcleo de recomendação local bloqueando CPF, cartão, senha, token e chave de API;
- Mini Experts consultando somente conhecimento aprovado da versão publicada, com rascunho e treinamento privados;
- direito ao Mini Expert validado no servidor em conjunto com o acesso ao curso vinculado;
- conversas e progresso de especialista isolados por `uid`, sem escrita direta do cliente;
- materiais de especialista com lista de tipos, limite de 20 MB, upload administrativo e leitura condicionada ao acesso duplo;
- publicação e restauração de versão limitadas a custom claim administrativa e registradas em auditoria;
- segredos somente no Secret Manager; arquivos públicos aceitam apenas chaves públicas.

## Operação obrigatória

- habilitar MFA nas contas Firebase, GitHub, Mercado Pago, domínio e mensageria;
- usar projetos/credenciais separados por ambiente e menor privilégio;
- validar regras no Emulator Suite e fazer homologação com contas de teste antes de produção;
- habilitar no Mercado Pago os tópicos `payment`, `subscription_preapproval` e `subscription_authorized_payment`;
- ativar alertas de erros, orçamento, picos de checkout e falhas de webhook;
- revisar dependências, logs e acessos periodicamente;
- definir retenção/eliminação de dados, consentimento de WhatsApp e resposta a incidentes;
- manter backup e restauração testados para Firestore e Storage;
- rotacionar imediatamente qualquer segredo exposto e invalidar sessões afetadas.

Nenhum sistema tem risco zero. Estes controles reduzem superfície e impacto, mas a segurança final também depende das credenciais, configurações do projeto, operação e homologação externas.
