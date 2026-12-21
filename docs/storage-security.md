# Segurança do Firebase Storage

## Diagnóstico da Missão 04

As regras anteriores já negavam caminhos desconhecidos, consultavam matrícula e entitlement e limitavam MIME/tamanho. Entretanto, administradores e alunos autorizados ainda gravavam diretamente nas pastas definitivas. O MIME vinha do navegador e não havia inspeção de assinatura, antivírus, quarentena ou auditoria. Um arquivo com MIME falso poderia ficar disponível antes de qualquer análise.

## Fluxo implementado

1. O navegador envia o arquivo somente para `quarantine/...`.
2. As regras vinculam caminho, UID, recurso, UUID, nome, tipo, tamanho e metadados. A quarentena não permite leitura, atualização ou exclusão pelo cliente.
3. `scanMarketplaceUpload` confirma novamente o ator e seu direito atual.
4. `file-type` compara a assinatura binária com o MIME declarado. TXT/CSV precisam ser UTF-8, não podem conter conteúdo ativo conhecido e CSV com fórmula executável é rejeitado.
5. O arquivo completo é enviado por HTTPS ao serviço antimalware privado.
6. Somente uma resposta autenticada `{ "clean": true }` permite copiar o objeto para o caminho final.
7. A cópia final recebe `scanStatus=clean`, hash SHA-256, `Content-Disposition: attachment`, cache privado e nenhum token público de download fornecido pelo cliente.
8. A origem em quarentena é removida e o resultado fica em `uploadAudits/{uploadId}`.

Se o scanner estiver indisponível, o processamento falha fechado: o arquivo permanece na quarentena ilegível e a auditoria registra `quarantined`. Se houver malware, assinatura divergente, conteúdo textual perigoso, tamanho inválido ou perda de autorização, o objeto é apagado e registrado como `rejected`.

## Contrato do scanner

- URL secreta HTTPS: `MALWARE_SCANNER_URL`.
- Credencial secreta: `MALWARE_SCANNER_TOKEN`.
- Requisição: `POST`, corpo binário, `Authorization: Bearer`, `X-Content-SHA256` e `X-Upload-Id`.
- Resposta limpa: HTTP 2xx e JSON `{ "clean": true, "engine": "clamav" }`.
- Resposta contaminada: HTTP 2xx e JSON `{ "clean": false, "engine": "clamav", "signature": "..." }`.

O serviço recomendado é um ClamAV privado em Cloud Run sem acesso público, aceitando somente a identidade da Function ou uma credencial rotacionada. A URL não pode ser controlada pelo usuário.

## Fronteiras de acesso

- Conteúdo final de cursos: escrito apenas pelo Admin SDK; leitura pública somente para curso publicado e objeto limpo, ou privada por matrícula/assinatura.
- Materiais de Mini Experts: leitura somente por administrador com MFA ou aluno com entitlement e curso ativo.
- Submissões: leitura somente pelo dono autorizado ou administrador; escrita final sempre pelo backend.
- Certificados: leitura pelo dono ou administrador; geração/escrita pelo backend.
- Exclusões e atualizações finais: backend apenas.

## Testes

- `npm --prefix functions test`: caminhos, metadados, MIME falso, CSV ativo e tipos exclusivos de curso.
- `npm run test:storage-rules`: Firebase Storage e Firestore Emulators com upload administrativo, entitlement, conta cruzada, MIME perigoso, leitura da quarentena e imutabilidade final.
- `npm run verify:homologation`: regressão e builds.

## Configuração externa pendente

É obrigatório publicar `storage.rules`, a Function e as regras do Firestore no mesmo projeto; configurar os dois segredos; habilitar App Check para Storage; conceder à identidade da Function somente os acessos necessários ao bucket, Auth e Firestore; e testar o arquivo EICAR em homologação. Objetos antigos sem `scanStatus=clean` deixam de ser acessíveis e precisam passar pelo fluxo de migração. Sem scanner configurado, nenhum upload novo é promovido — comportamento intencional de falha fechada.
