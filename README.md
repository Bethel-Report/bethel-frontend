# Bethel Report Frontend

## Sobre

Interface web do Bethel Report para membros e administradores acompanharem e gerenciarem as atividades dos Bethéis conforme suas permissões.

- Login e admissão de usuários por convite via Keycloak.
- Gestão de Bethéis, usuários e perfis de acesso.
- Feed de atividades, orientações e comunicados com anexos.
- Criação e preenchimento de formulários, com consulta às respostas.
- Registro de receitas e despesas e consulta ao resumo financeiro.
- Solicitação de relatórios em PDF e XLSX com recebimento por e-mail.
- Central de notificações com marcação de leitura.

## Tecnologias

- React
- TypeScript
- Vite
- Tailwind CSS
- TanStack Query
- Keycloak JS

## Pré-requisitos

- Git
- Docker com Compose v2 para execução em contêiner.
- Backend e Keycloak ativos, com o cliente público `bethel-report-frontend` configurado para `http://localhost:3000`.

## Guia de instalação

1. **Clone o repositório.**

   ```bash
   git clone --branch develop https://github.com/Bethel-Report/bethel-frontend.git
   cd bethel-frontend
   ```

2. **Crie o arquivo de configuração.**

   ```bash
   cp .env.example .env
   ```

   Os valores do exemplo apontam para a API na mesma origem e para o Keycloak em `http://localhost:8081`. Se mudar a origem do frontend, ajuste também as URLs de redirecionamento no `.env` e no cliente do Keycloak.

3. **Inicie primeiro o broker e o backend.** Os respectivos guias configuram as redes `net1` e `bethel-observability`. [Message Broker](https://github.com/Bethel-Report/message-broker) · [Backend](https://github.com/Bethel-Report/bethel-backend)
4. **Instale as dependências na imagem, compile e inicie o Nginx.**

   ```bash
   docker compose up -d --build
   ```

   Acesse `http://localhost:3000`. O Nginx encaminha `/api` para `backend:8080`. As variáveis `VITE_*` são incorporadas na compilação. Refaça o build após alterar o `.env`.

## Testes

Com Node.js 22.22.2 e Yarn Classic 1.x, instale as dependências e execute a suíte do Vitest na raiz do repositório.

```bash
yarn install --frozen-lockfile
yarn test
```

Para rodar os testes de ponta a ponta com Playwright, suba o ambiente Docker isolado. O Compose E2E espera os repositórios irmãos `bethel-backend`, `bethel-worker` e `bethel-message-broker` (nome local do clone de `message-broker`). [Guia do ambiente E2E](e2e/README.md)

Com os serviços E2E ativos e as dependências do frontend instaladas, rode na raiz do repositório.

```bash
yarn e2e:install
yarn e2e --project=chromium
```
