# Segurança do V4NT Marketplace

## Fronteira de pagamento

O checkout usa o Payment Brick incorporado à página. O provedor tokeniza cartão e CVV; o frontend envia à Cloud Function apenas o token efêmero e os campos necessários. A função ignora totais vindos do navegador, lê preço/cupom/order bump no Firestore, cria uma chave idempotente e libera matrícula somente para pagamento `approved`. O pedido persistido não contém token, cartão, CVV nem CPF.

Pix e boleto também nascem dentro do Brick. QR Code, código copia-e-cola e resultado aparecem na própria página. Um boleto pode exigir a abertura do documento HTTPS hospedado pelo Mercado Pago, mas a compra não usa Checkout Pro nem redireciona o usuário para concluir o fluxo.

## Controles aplicados

- autenticação Firebase e sessão limitada à aba;
- papel administrativo via custom claim assinada;
- App Check obrigatório na função de pagamento;
- limite de cinco tentativas de checkout por cinco minutos e por usuário;
- preço recalculado no servidor e moeda fixada em BRL;
- webhook HMAC com janela temporal, comparação constante e consulta do pagamento direto ao provedor;
- validação de valor/moeda antes da matrícula;
- idempotência em pagamento, webhook, matrícula e evento de comunicação;
- Firestore/Storage com negação por padrão e limites de campos/tamanho;
- CSP, HSTS, proteção de enquadramento, política de permissões e `nosniff`;
- núcleo de recomendação local bloqueando CPF, cartão, senha, token e chave de API;
- segredos somente no Secret Manager; arquivos públicos aceitam apenas chaves públicas.

## Operação obrigatória

- habilitar MFA nas contas Firebase, GitHub, Mercado Pago, domínio e mensageria;
- usar projetos/credenciais separados por ambiente e menor privilégio;
- validar regras no Emulator Suite e fazer homologação com contas de teste antes de produção;
- ativar alertas de erros, orçamento, picos de checkout e falhas de webhook;
- revisar dependências, logs e acessos periodicamente;
- definir retenção/eliminação de dados, consentimento de WhatsApp e resposta a incidentes;
- manter backup e restauração testados para Firestore e Storage;
- rotacionar imediatamente qualquer segredo exposto e invalidar sessões afetadas.

Nenhum sistema tem risco zero. Estes controles reduzem superfície e impacto, mas a segurança final também depende das credenciais, configurações do projeto, operação e homologação externas.
