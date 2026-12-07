# Ambiente E2E isolado

Este Compose reúne o back-end, Keycloak, PostgreSQL, RabbitMQ, MinIO, worker e Mailpit. O front-end roda pelo `webServer` do Playwright. A rede `bethel-report-e2e-net`, as portas e os volumes `bethel-report-e2e-*` são próprios; os Compose de desenvolvimento não são usados.

## Preparação

1. Copie `.env.e2e.example` para `.env.e2e`, substitua as senhas de exemplo e defina `E2E_BOOTSTRAP_ADMIN_ENABLED=true` para preparar a conta usada no teste de autenticação.
2. A partir da raiz de `bethel-frontend`, copie `.env.e2e.example` para `.env.e2e` e ajuste as URLs, se necessário.
3. Instale as dependências do front-end com `npm ci` e o Chromium com `npm run e2e:install`.

Na primeira inicialização, o Compose importa a definição de realm existente numa instância Keycloak E2E nova, cria a conta técnica `admin` no realm `master` e executa o bootstrap de cliente do back-end. As migrations do back-end criam o schema no PostgreSQL E2E. Essa inicialização já foi concluída; os volumes próprios estão ativos.

O usuário de negócio `admin@bethelreport.local` é controlado por `E2E_BOOTSTRAP_ADMIN_ENABLED` (desligado no exemplo). Ao habilitá-lo, Keycloak cria a conta com senha permanente de teste, e o back-end cria o perfil, a permissão `GRANDE_CONSELHO` e o Bethel inicial. Esse endereço é necessário para o ator de sistema reconhecido pela trilha de auditoria do back-end; o realm e o banco continuam isolados para E2E.

O teste de autenticação lê `E2E_BOOTSTRAP_ADMIN_EMAIL` e `E2E_BOOTSTRAP_ADMIN_PASSWORD` do `.env.e2e` local do Compose. Use apenas a conta de teste deste realm isolado; nunca coloque credenciais em arquivos versionados.

## Organização dos testes

Os tópicos são independentes e podem executar em qualquer ordem, inclusive em paralelo. Nenhum teste usa a conta ou o Bethel criado por outro teste.

| Arquivo                   | Cobertura                                                                                       | Preparação                                                                     |
| ------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `tests/admission.spec.ts` | Convite pela interface, e-mail no Mailpit, senha e perfil Keycloak, conclusão do cadastro       | Bethel próprio criado por API; conta convidada pela interface                  |
| `tests/users.spec.ts`     | Busca, filtros, detalhes, validação e edição persistida, permissões e autoexclusão              | Bethel, membro e permissão próprios preparados por APIs reais                  |
| `tests/bethels.spec.ts`   | Cadastro, número duplicado, edição, situação e isolamento                                       | Bethel e membro próprios por API; segundo Bethel cadastrado pela interface     |
| `tests/forms.spec.ts`     | Criação, publicação, rascunho de respostas, campos obrigatórios, envio, consulta e encerramento | Bethel e Conselho de Bethel próprios por API; formulário criado pela interface |

As fixtures de `helpers/fixtures.ts` fornecem a sessão administrativa e sessões separadas com papel de membro ou Conselho de Bethel. `helpers/test-data.ts` registra os recursos de cada teste com identificadores únicos. Nos testes de usuários, Bethéis e formulários, a conta é criada pela API `/api/users`, recebe permissão pela API `/api/permissions` e tem e-mail verificado, senha permanente e ações obrigatórias configurados pela API administrativa do Keycloak E2E. Essa preparação não lê mensagens do Mailpit nem percorre o fluxo de admissão. A API de criação de usuários pode enviar sua mensagem normal, que permanece no Mailpit.

A sessão usada nas verificações entra pelo front-end real. A limpeza usa o token da sessão real do membro. Se necessário, abre uma nova sessão da mesma conta temporária pelo front-end para obter outro token; não altera a configuração de clientes, roles ou realm.

A admissão continua verificando o e-mail real e as telas do Keycloak. A autoexclusão pela interface fica no teste de usuários. Os testes de admissão e Bethéis limpam o membro pela API de autoexclusão. Essa operação remove a identidade Keycloak e mantém o cadastro anonimizado no PostgreSQL E2E. Se a admissão falhar antes de terminar, a limpeza revoga o convite e remove a identidade temporária.

A limpeza tem um prazo próprio de 60 segundos, executa em ordem inversa à criação e continua tentando os demais recursos se uma operação falhar. Os formulários publicados são encerrados pela limpeza; rascunhos que não chegaram a ser publicados permanecem como rascunho. Formulários, respostas e notificações geradas permanecem como histórico E2E, pois não há API de exclusão desses registros. Os Bethéis de apoio e o Bethel cadastrado pela interface são desativados; seus registros permanecem no banco E2E. Nenhum Bethel preexistente é reutilizado ou alterado. As mensagens permanecem no Mailpit para diagnóstico.

As verificações de isolamento confirmam que o membro consulta seu próprio Bethel e recebe `403` ao consultar ou alterar o outro e ao listar todos os Bethéis. Uma nova leitura administrativa confirma que a tentativa negada não alterou os dados.

Na raiz do front-end, cada tópico pode ser executado sozinho:

```sh
npm run e2e -- e2e/tests/admission.spec.ts --project=chromium
npm run e2e -- e2e/tests/users.spec.ts --project=chromium
npm run e2e -- e2e/tests/bethels.spec.ts --project=chromium
npm run e2e -- e2e/tests/forms.spec.ts --project=chromium
```

As senhas geradas para o ambiente ficam no arquivo local ignorado `.env.e2e`; ele não é versionado. A conta técnica usa `E2E_KEYCLOAK_ADMIN` e `E2E_KEYCLOAK_ADMIN_PASSWORD` nesse arquivo.

## Inicialização

Na pasta `e2e/`, após a confirmação do plano de dados:

```sh
docker compose --env-file .env.e2e -f docker-compose.yml up --build -d
```

Na raiz de `bethel-frontend/`:

```sh
npm run e2e
```

Para encerrar sem remover dados:

```sh
docker compose --env-file .env.e2e -f docker-compose.yml down
```

Não use `down -v`, pois esse parâmetro remove os volumes E2E. Não use os Compose individuais para administrar este stack.

## Endereços locais

- Front-end: `http://localhost:3300`
- API: `http://localhost:18080`
- Keycloak: `http://localhost:18081`
- RabbitMQ Management: `http://localhost:25672`
- MinIO: `http://localhost:19000` (console `19001`)
- Mailpit: `http://localhost:18025`
- PostgreSQL: `127.0.0.1:15432`

As portas podem ser alteradas em `.env.e2e` nesta pasta; ajuste também `.env.e2e` na raiz do front-end para a porta pública do Keycloak, se necessário.
