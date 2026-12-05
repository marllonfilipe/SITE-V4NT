# Ativação de produção — V4NT Marketplace

## Valores externos necessários

Firebase:

- IDs dos projetos de desenvolvimento, homologação e produção;
- configuração Web pública de cada projeto;
- domínio definitivo e domínios autorizados do Auth;
- site key reCAPTCHA Enterprise para App Check;
- conta operacional autorizada a publicar e atribuir custom claims.

Mercado Pago:

- Public Key do ambiente correto, injetada no runtime do navegador;
- Access Token e Webhook Secret no Firebase Secret Manager;
- URL pública da função `mercadoPagoWebhook` registrada no painel para os tópicos `payment`, `subscription_preapproval` e `subscription_authorized_payment`;
- conta e cartões de teste para homologação; credenciais de produção somente após aprovação.

Comunicação:

- chave Resend, remetente/domínio validados e política de descadastro;
- token, Phone Number ID, versão da Graph API e template WhatsApp aprovado;
- consentimento explícito e telefone normalizado antes de incluir o canal WhatsApp.

## Sequência segura

1. Publique primeiro em desenvolvimento, execute seed e valide todas as negações/permissões no emulador.
2. Publique em homologação, ative App Check em modo de observação, faça login Google real e pagamentos de teste de cartão, Pix e boleto.
3. Confirme criação, renovação, crédito mensal, cancelamento e expiração de assinatura; repetição/atraso de webhooks, divergência de valor, rate limit, estorno e pagamento pendente.
4. Valide que somente `approved` cria matrícula e que repetição não duplica acesso nem mensagem.
5. Ative enforcement do App Check e execute teste de regressão completo.
6. Só então injete credenciais de produção, carregue catálogo revisado e publique por fast-forward.

Sem esses valores e uma conta externa autorizada, o repositório está preparado, mas não pode realizar cobrança real ou homologação verdadeira.
