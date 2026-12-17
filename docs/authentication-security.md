# Autenticação e autorização do Marketplace

## Controles implementados

- O ambiente publicado sempre usa Firebase; `provider: "local"`, contas locais e listas locais de administradores são descartados fora de `localhost`, `127.0.0.1` e `::1`.
- O frontend não obtém permissões a partir do perfil ou do armazenamento do navegador. A função administrativa depende do Custom Claim `admin` emitido pelo Firebase.
- Contas precisam ter e-mail verificado. Cadastros por e-mail recebem a mensagem de confirmação antes da primeira sessão.
- Contas com o claim `admin` precisam comprovar um segundo fator. O primeiro acesso orienta o cadastro por SMS; sessões seguintes aceitam fatores SMS ou TOTP já cadastrados.
- Escritas administrativas exigem `auth_time` de no máximo dez minutos. O frontend solicita reautenticação por senha ou Google e as regras repetem a validação.
- A renovação forçada do ID token valida sessões comuns no Firebase. Para administradores, a função `validateMarketplaceSession` verifica novamente o token com `checkRevoked: true`; se a função ainda não estiver implantada, o acesso administrativo falha de forma fechada sem interromper o login dos alunos.
- Recuperação de senha usa `sendPasswordResetEmail`; a interface devolve mensagem neutra para não confirmar se um endereço está cadastrado.
- Firestore e Storage exigem e-mail verificado e MFA para acesso administrativo. Dados privados continuam limitados pelo UID do proprietário.

## Configuração externa obrigatória

Estas etapas precisam ser verificadas no projeto Firebase antes da publicação coordenada:

1. Atualizar Firebase Authentication para Identity Platform, quando ainda não estiver ativo.
2. Ativar MFA por SMS, definir as regiões autorizadas e cadastrar números de teste apenas em desenvolvimento/homologação.
3. Confirmar os domínios de produção e homologação em **Authentication > Settings > Authorized domains**.
4. Revisar remetente, URL e texto dos modelos de verificação de e-mail e recuperação de senha.
5. Atribuir o Custom Claim `admin: true` somente por uma rotina confiável com Admin SDK; nunca gravar `role` no perfil como fonte de autorização.
6. Publicar `validateMarketplaceSession`, as regras do Firestore, as regras do Storage e o frontend na mesma janela de mudança.
7. Revogar refresh tokens de administradores desligados ou comprometidos com `revokeRefreshTokens(uid)` e remover o claim administrativo.
8. Validar ao menos duas contas administrativas reais com segundo fator e um procedimento interno de recuperação de acesso.

## Verificação local

```text
npm test
npm --prefix functions test
npm run test:auth-rules
npm run verify:homologation
```

`test:auth-rules` usa um projeto Firebase de demonstração e comprova no emulador que:

- usuário comum não escreve no catálogo;
- claim administrativo sem MFA não autoriza escrita;
- sessão administrativa com mais de dez minutos não autoriza escrita;
- administrador com MFA e autenticação recente pode executar a operação;
- duas contas comuns permanecem isoladas;
- conta sem e-mail verificado não acessa perfil privado.

## Limites desta entrega

- A ativação do Identity Platform, MFA, domínios, modelos de e-mail e Custom Claims ocorre no console/ambiente Firebase e não pode ser comprovada apenas pelo repositório.
- O teste local não envia SMS nem e-mail real e não substitui homologação com contas e números controlados.
- App Check, limites de tentativas de login e proteção ampliada contra abuso pertencem à Missão 05.
