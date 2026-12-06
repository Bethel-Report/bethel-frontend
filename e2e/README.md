# Ambiente E2E isolado

Este Compose reúne o back-end, Keycloak, PostgreSQL, RabbitMQ, MinIO, worker e Mailpit. O front-end roda pelo `webServer` do Playwright. A rede `bethel-report-e2e-net`, as portas e os volumes `bethel-report-e2e-*` são próprios; os Compose de desenvolvimento não são usados.

## Preparação

1. Copie `.env.e2e.example` para `.env.e2e`, substitua as senhas de exemplo e defina `E2E_BOOTSTRAP_ADMIN_ENABLED=true` para preparar a conta usada no teste de autenticação.
2. A partir da raiz de `bethel-frontend`, copie `.env.e2e.example` para `.env.e2e` e ajuste as URLs, se necessário.
3. Instale as dependências do front-end com `npm ci` e o Chromium com `npm run e2e:install`.

Na primeira inicialização, o Compose importa a definição de realm existente numa instância Keycloak E2E nova, cria a conta técnica `admin` no realm `master` e executa o bootstrap de cliente do back-end. As migrations do back-end criam o schema no PostgreSQL E2E. Essa inicialização já foi concluída; os volumes próprios estão ativos.

O usuário de negócio `admin@bethelreport.local` é controlado por `E2E_BOOTSTRAP_ADMIN_ENABLED` (desligado no exemplo). Ao habilitá-lo, Keycloak cria a conta com senha permanente de teste, e o back-end cria o perfil, a permissão `GRANDE_CONSELHO` e o Bethel inicial. Esse endereço é necessário para o ator de sistema reconhecido pela trilha de auditoria do back-end; o realm e o banco continuam isolados para E2E.

O teste de autenticação lê `E2E_BOOTSTRAP_ADMIN_EMAIL` e `E2E_BOOTSTRAP_ADMIN_PASSWORD` do `.env.e2e` local do Compose. Use apenas a conta de teste deste realm isolado; nunca coloque credenciais em arquivos versionados.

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
