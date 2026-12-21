# Ativação de produção — V4NT Marketplace

## Valores externos necessários

Firebase:

- IDs dos projetos de desenvolvimento, homologação e produção;
- configuração Web pública de cada projeto;
- domínio definitivo e domínios autorizados do Auth;
- site key reCAPTCHA Enterprise para App Check;
- conta operacional autorizada a publicar e atribuir custom claims.
- serviço privado de varredura antimalware compatível com o contrato descrito em `storage-security.md`;
- enforcement de App Check habilitado também para Cloud Storage após observação em homologação.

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

## Ativação dos Mini Experts

1. Publique `firestore.rules`, `storage.rules` e as Cloud Functions no mesmo projeto e ambiente.
2. Execute o seed somente no projeto revisado; confira os vínculos `courseId`, preços e estados publicados antes de expor o catálogo.
3. Defina a custom claim administrativa fora do navegador e renove o token da conta operadora.
4. Teste separadamente compra individual e pacote, incluindo pagamento pendente, recusado, aprovado, reenvio do webhook e divergência de valor.
5. Confirme que aluno sem direito não lê chat, progresso, materiais, treinamento, rascunho ou versões; confirme que o administrador consegue publicar e restaurar uma versão.
6. Faça revisão humana do conhecimento consolidado antes de cada publicação. O sistema não extrai nem aprova automaticamente o conteúdo dos arquivos enviados.
7. Configure `MALWARE_SCANNER_URL` e `MALWARE_SCANNER_TOKEN`, teste arquivo limpo, assinatura MIME falsa, EICAR e indisponibilidade do scanner; sem resposta limpa, o arquivo deve permanecer na quarentena.
8. Migre materiais preexistentes: recoloque cada arquivo na quarentena, aguarde `uploadAudits.result = clean` e só então remova a cópia antiga. As novas regras não liberam objetos finais sem `scanStatus = clean`.

## Planos comerciais oficiais

- Academy por usuário/mês: Essential `R$ 229`, Professional `R$ 329`, Corporate `R$ 449` e Elite `R$ 699`;
- Mini Experts por pacote/mês: Start `R$ 297` para 1 especialista, Pro `R$ 497` para até 3 e Business `R$ 897` para até 7;
- antes do seed em produção, remover ou migrar documentos antigos de planos somente após confirmar que não há assinaturas ativas ligadas aos identificadores anteriores;
- antes de vender os pacotes mensais de Mini Experts, implementar e homologar no backend a seleção e troca de especialistas, limites, usuários autorizados, direitos incluídos no Elite, renovação, cancelamento e webhooks. A interface atual não simula essa cobrança.

Sem esses valores e uma conta externa autorizada, o repositório está preparado, mas não pode realizar cobrança real ou homologação verdadeira.
