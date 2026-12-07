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
| `tests/publications.spec.ts` | Criação direcionada, edição, upload e download, isolamento e exclusão | Dois Bethéis e sessões próprias; publicação e anexo criados pela interface |
| `tests/notifications.spec.ts` | Entrega por destinatário, sino e lista, marcação como lida, contador, persistência e isolamento | Duas publicações direcionadas por API, membro destinatário e Conselho de outro Bethel |
| `tests/report-generations.spec.ts` | Solicitação financeira em PDF e XLSX, período inválido, conclusão assíncrona, download, e-mail e isolamento | Conselho e membro com Bethéis próprios; movimentações preparadas por API |
| `tests/transactions.spec.ts` | Receita e despesa, valor mínimo, edição persistida, totais, filtros, isolamento e exclusão | Conselho e membro com Bethéis próprios; movimentações criadas pela interface |
| `tests/form-response-isolation.spec.ts` | Isolamento bilateral de listagem, consulta, gravação e envio; respostas preservadas e envio legítimo | Dois Conselhos de Bethéis distintos e formulário próprio por API |
| `tests/listings.spec.ts` | Paginação, resultados vazios e recuperação de erros nas principais listagens; histórico de gerações pela API | Registros próprios para ultrapassar o tamanho de página, sem reutilizar histórico |
| `tests/forms.spec.ts`     | Criação, publicação, rascunho de respostas, campos obrigatórios, envio, consulta e encerramento | Bethel e Conselho de Bethel próprios por API; formulário criado pela interface |

As fixtures de `helpers/fixtures.ts` fornecem a sessão administrativa e sessões separadas com papel de membro ou Conselho de Bethel. `helpers/test-data.ts` registra os recursos de cada teste com identificadores únicos. Nos testes de usuários, Bethéis, formulários, publicações, transações e geração de relatórios, a conta é criada pela API `/api/users`, recebe permissão pela API `/api/permissions` e tem e-mail verificado, senha permanente e ações obrigatórias configurados pela API administrativa do Keycloak E2E. Essa preparação não lê mensagens do Mailpit nem percorre o fluxo de admissão. A API de criação de usuários pode enviar sua mensagem normal, que permanece no Mailpit.

A sessão usada nas verificações entra pelo front-end real. A limpeza usa o token da sessão real do membro. Se necessário, abre uma nova sessão da mesma conta temporária pelo front-end para obter outro token; não altera a configuração de clientes, roles ou realm.

A admissão continua verificando o e-mail real e as telas do Keycloak. A autoexclusão pela interface fica no teste de usuários. Os testes de admissão e Bethéis limpam o membro pela API de autoexclusão. Essa operação remove a identidade Keycloak e mantém o cadastro anonimizado no PostgreSQL E2E. Se a admissão falhar antes de terminar, a limpeza revoga o convite e remove a identidade temporária.

A limpeza tem um prazo próprio de 60 segundos, executa em ordem inversa à criação e continua tentando os demais recursos se uma operação falhar. As transações criadas pelo teste são excluídas pela API na limpeza, inclusive se o cenário falhar. Os totais são verificados apenas no Bethel próprio do teste, sem depender dos valores globais do ambiente. Publicações criadas pelo teste são excluídas pela API, inclusive em caso de falha. A exclusão remove os registros de anexos e agenda a remoção dos objetos no MinIO pelo mecanismo normal do back-end; o teste verifica a indisponibilidade pela API, sem inspecionar a fila de limpeza. Os formulários publicados são encerrados pela limpeza; rascunhos que não chegaram a ser publicados permanecem como rascunho. Formulários, respostas e notificações geradas permanecem como histórico E2E, pois não há API de exclusão desses registros. Os Bethéis de apoio e o Bethel cadastrado pela interface são desativados; seus registros permanecem no banco E2E. Nenhum Bethel preexistente é reutilizado ou alterado. As mensagens permanecem no Mailpit para diagnóstico.

As verificações de isolamento confirmam que o membro consulta seu próprio Bethel e recebe `403` ao consultar ou alterar o outro e ao listar todos os Bethéis. Uma nova leitura administrativa confirma que a tentativa negada não alterou os dados.

Na raiz do front-end, cada tópico pode ser executado sozinho:

```sh
npm run e2e -- e2e/tests/admission.spec.ts --project=chromium
npm run e2e -- e2e/tests/users.spec.ts --project=chromium
npm run e2e -- e2e/tests/bethels.spec.ts --project=chromium
npm run e2e -- e2e/tests/forms.spec.ts --project=chromium
npm run e2e -- e2e/tests/form-response-isolation.spec.ts --project=chromium
npm run e2e -- e2e/tests/listings.spec.ts --project=chromium
npm run e2e -- e2e/tests/publications.spec.ts --project=chromium
npm run e2e -- e2e/tests/transactions.spec.ts --project=chromium
npm run e2e -- e2e/tests/report-generations.spec.ts --project=chromium
npm run e2e -- e2e/tests/notifications.spec.ts --project=chromium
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

## Diagnóstico de intermitência de autenticação

A inicialização SSO e a preparação das sessões têm prazos explícitos, independentes do corpo do teste. No convite, depois de definir a senha, o cenário aceita a retomada da sessão pelo Keycloak ou a tela de entrada, prosseguindo pelas ações de perfil e pela conclusão de cadastro exigidas. Não há pausas fixas nem repetição automática de cliques.

Para repetir os dois fluxos em paralelo:

```sh
npm run e2e -- e2e/tests/admission.spec.ts e2e/tests/users.spec.ts --project=chromium --repeat-each=5
```

O `webServer` do Playwright executa `npm run e2e:serve`: gera um build com `--mode e2e` na pasta ignorada `.e2e-dist/` e inicia o Vite Preview com proxy para o back-end isolado. Assim, as rotas lazy já estão compiladas antes dos testes, sem recompilação ou otimização de dependências durante a navegação. Os scripts habituais `dev`, `build` e `preview` continuam com suas configurações próprias. A verificação de tipos pode ser executada separadamente com `npm run typecheck`.

O build E2E usa `chunkSizeWarningLimit: 1000` (kB) para evitar o aviso do bundle principal atual, de aproximadamente 680 kB. Esse ajuste só muda o limite do aviso no E2E; não reduz o bundle nem altera o limite do build de produção.

## Geração de relatórios

`tests/report-generations.spec.ts` solicita relatórios financeiros PDF e XLSX pela tela Meu Bethel. O acompanhamento usa a API `/api/bethels/{id}/report-generations`, pois a interface atual oferece apenas solicitação e confirmação do envio por e-mail. O teste aguarda `COMPLETED` com prazo de 60 segundos por solicitação, sem exigir observar o estado intermediário `PROCESSING`, que pode durar menos que o intervalo de consulta. Falhas mostram o status e `failureReason` retornados pela API.

O cenário exercita PostgreSQL, outbox, RabbitMQ, worker, MinIO e SMTP no Mailpit. Confere tipo e assinatura do arquivo, a presença do workbook no XLSX e a igualdade entre os bytes baixados e os recebidos no e-mail da conta temporária. Não compara a apresentação nem todas as células ou valores do conteúdo gerado. Formulários respondidos são cobertos pelo tópico de formulários; a exportação usa dados financeiros próprios.

As movimentações são excluídas na limpeza e as contas e Bethéis seguem a limpeza comum. Solicitações, outbox, arquivos gerados no MinIO e e-mails permanecem como histórico E2E, pois não há endpoint de exclusão da geração. O teste não remove registros ou objetos diretamente.

A confirmação do cenário usa o fechamento do diálogo, a resposta `201` e a consulta do registro persistido. Há uma lacuna visual observada: `BethelReportDialog` chama `toast.success`, mas o aplicativo atual não monta um `Toaster`, portanto essa mensagem não é exibida. O teste não exige essa mensagem nem modifica a interface.

## Telemetria e execução interrompida

O servidor exclusivo do E2E recebe `POST /telemetry/v1/traces` e `/telemetry/v1/logs` localmente, responde `204` e descarta o corpo, sem tentar usar o coletor de desenvolvimento na porta 4318. A instrumentação do aplicativo continua ativa; esta suíte não valida entrega ou armazenamento de telemetria. O proxy das APIs de negócio permanece ligado ao back-end E2E real.

O trace é mantido desde a primeira falha, mesmo sem retry. Consulte o relatório com `npx playwright show-report`. O resultado `did not run` junto de `status: interrupted` em `test-results/.last-run.json` indica interrupção da execução; não equivale a uma falha individual em cada teste restante. Erros de páginas ou canais fechados durante a interrupção podem ser consequências dela.

## Notificações

`tests/notifications.spec.ts` cria duas publicações reais destinadas exclusivamente ao membro temporário. O cenário verifica as notificações geradas pelo back-end, o sino de notificações recentes, a lista completa, a marcação como lida pelas duas interfaces, a persistência após recarregar e a idempotência da marcação pela API. Outro usuário recebe `403` ao tentar consultar ou marcar as associações do destinatário; uma consulta do proprietário confirma que a tentativa não alterou seu estado.

O contador exibido é comparado com a resposta real da API após a marcação, sem assumir que apenas as duas notificações próprias existam. Isso permite executar o teste junto de formulários, cuja publicação pode notificar todos os usuários ativos. O teste não depende de aguardar o polling de 60 segundos do sino: recarrega a sessão após preparar os eventos. Não valida entrega em tempo real.

As publicações de apoio são excluídas pela limpeza comum e as contas e Bethéis seguem a limpeza das fixtures. Não há remoção direta de notificações no banco: os registros seguem o comportamento normal da aplicação e permanecem como histórico E2E quando retidos.

## Isolamento de respostas

`tests/form-response-isolation.spec.ts` usa dois Conselhos com o mesmo papel e Bethéis distintos. Ambos criam respostas para o mesmo formulário; a listagem de cada sessão contém somente seu relatório. As consultas, alterações e tentativas de envio do relatório alheio retornam `403` nos dois sentidos. Uma nova leitura verifica que o conteúdo, a situação de rascunho e a data de envio permaneceram intactos. Cada Conselho recupera sua resposta na interface e consegue enviá-la; o Grande Conselho consulta os dois resultados. Não se usa um papel sem permissão de edição como substituto da verificação de isolamento.

## Listagens e falhas

`tests/listings.spec.ts` reúne cenários em etapas, com registros próprios e identificador exclusivo. A paginação verifica os identificadores visíveis, o avanço, o retorno e os limites dos controles, sem depender da quantidade de dados preexistentes.

| Listagem | Paginação | Estado vazio | Falha e recuperação |
| --- | --- | --- | --- |
| Usuários | 7 contas próprias, página de 6 | Busca sem correspondência | `503` e nova tentativa real |
| Bethéis | 7 Bethéis próprios, página de 6 | Busca sem correspondência | `503` e nova tentativa real |
| Formulários | 6 rascunhos próprios filtrados, página de 5 | Busca sem correspondência | `503` e nova tentativa real |
| Publicações | 11 publicações direcionadas, página de 6 | Busca sem correspondência | `503` e nova tentativa real |
| Finanças | 6 movimentações do Bethel próprio, página de 5 | Período sem movimentações | `503` e nova tentativa real |
| Notificações | 11 eventos direcionados à conta própria, página de 10 | Não exigido: publicações de formulários concorrentes também podem gerar notificações | `503` e nova tentativa real |
| Respostas dos Bethéis | 6 respostas enviadas por Bethéis próprios, página de 5 | Formulário próprio antes dos envios | `503` e nova tentativa real |
| Gerações de relatórios | 3 solicitações próprias em páginas de 2 pela API | Histórico próprio antes das solicitações | Parâmetro inválido retorna `400`; consulta válida retorna `200` |

Somente as falhas de carregamento são injetadas, via `page.route`, nas requisições GET da página do teste. A interceptação é removida antes de clicar em Tentar novamente. Não são simulados dados de sucesso, contas, permissões, gravações ou processamento pelo worker; nenhum serviço compartilhado é parado. O teste verifica recuperação da leitura, não falhas em gravações nem entrega em tempo real. A instrumentação de requests do Playwright desabilita o cache HTTP do contexto durante o cenário de falha.

As contas, permissões e Bethéis são exclusivos; as publicações e movimentações são excluídas pela limpeza comum. Formulários publicados são encerrados; rascunhos, respostas, notificações e arquivos de gerações seguem a retenção já descrita neste documento.


## GitHub Actions: execução automática e manual

O workflow `.github/workflows/e2e.yml` executa a suíte Chromium em um runner Ubuntu 24.04 efêmero do GitHub. Ele permite execução manual por `workflow_dispatch` e é reutilizado pelo CI por `workflow_call`.

1. Revise e faça commit dos arquivos desta integração no frontend.
2. Publique o workflow na branch padrão do repositório para disponibilizar o botão de execução manual.
3. Em **Actions → E2E → Run workflow**, selecione a branch do frontend que será validada.
4. Consulte o resultado e baixe o artefato `e2e-<run_id>-<attempt>` em caso de falha.

O frontend utiliza o commit selecionado pelo Actions. As outras três dependências são públicas e seus commits completos estão fixados em `e2e/dependencies.json`; nenhum token adicional é necessário. O checkout verifica se os commits efetivos correspondem ao manifesto. Para atualizar uma dependência, altere seu SHA em uma PR e execute este workflow antes de integrar. `versions.json` registra a combinação efetivamente usada.

O runner organiza os quatro checkouts como pastas irmãs. O Compose local é reutilizado com `e2e/docker-compose.ci.yml`, que habilita o endpoint de prontidão do worker apenas no CI. As imagens são construídas com cache por serviço; o primeiro build, especialmente do MinIO, pode demorar. A execução tem limite de 45 minutos.

O preparo gera senhas aleatórias, arquivos `.env.e2e` novos e uma conta administrativa exclusiva `admin@bethelreport.local`. Os segredos são mascarados no log. Arquivos de ambiente existentes nunca são sobrescritos. Os comandos que preparam ou encerram o stack recusam execução fora de um runner hospedado pelo GitHub. Não use este workflow em runner próprio com dados persistentes.

Antes dos testes, são conferidos os serviços, a conclusão do bootstrap Keycloak, os endpoints HTTP, o usuário administrativo no PostgreSQL e a prontidão do worker. O Playwright inicia o frontend com o `webServer` existente, usando um worker e uma repetição de falhas no CI.

Relatórios, screenshots, vídeos, traces e logs limitados dos serviços ficam como artefatos por sete dias. Os logs coletados removem os segredos gerados e tokens Bearer. Traces e vídeos podem conter dados e credenciais temporárias do teste: mantenha o acesso aos artefatos restrito; não publique o relatório em um site público. Arquivos de ambiente e dumps de banco não são enviados.

A coleta de diagnóstico e o encerramento usam `always()`. Não são removidos volumes explicitamente; o GitHub descarta o runner ao final. Um cancelamento forçado pode interromper a limpeza, mas os recursos permanecem restritos à máquina descartável.

A primeira execução remota ainda é necessária para validar esta combinação de commits e o tempo de build no runner. A integração automática está configurada, mas a validação real no GitHub ainda está pendente.


### Sequência do CI

Em pull requests e pushes para `develop` e `main`, o workflow `CI` executa:

1. Lint, verificação de tipos e testes unitários em paralelo.
2. Build, após o sucesso das três verificações.
3. E2E, após o sucesso do build, usando o mesmo workflow da execução manual.
4. Check final `CI aprovado`, que exige sucesso de todas as etapas, incluindo E2E. Falhas, cancelamentos e etapas puladas reprovam esse check.

O workflow `notify-parent.yml` permanece integralmente com a configuração original: ele dispara independentemente em cada push para `develop`. Não é chamado pelo CI, e o CI/E2E não recebe `BETHEL_DISPATCH_TOKEN`. Uma falha no CI posterior ao push não bloqueia essa notificação. A aprovação deve ser exigida antes do merge, pela proteção da branch.

Execuções antigas do mesmo evento e referência são canceladas quando chega uma nova. A execução manual tem um grupo de concorrência diferente, para não cancelar a execução automática.

Após publicar e validar a primeira execução, configure a proteção de `develop` e `main` no GitHub:

1. Exija pull request antes de integrar alterações.
2. Exija o status check `CI aprovado`, selecionando o nome exato apresentado pelo GitHub na primeira execução e GitHub Actions como origem.
3. Exija que a branch esteja atualizada antes do merge (modo estrito).
4. Aplique a regra também aos administradores e remova exceções de bypass que permitam integrar código sem validação.

Essas regras dependem da configuração do repositório e não são criadas por estes arquivos. Até habilitá-las, o CI registra falhas, mas não impede sozinho o merge. O check final evita aceitar o E2E como simplesmente pulado quando uma dependência falha. A execução manual isolada do E2E não produz `CI aprovado`.

O fluxo resultante é: PR aprovada pelo CI → merge em `develop` → push dispara a notificação original. Isso valida a integração antes do merge; não garante esperar a repetição do E2E no commit pós-merge. Bloquear a notificação após esse push exigiria alterar o fluxo de notificação ou o repositório pai, o que não faz parte desta configuração.

Se a equipe usar merge queue, será necessário também configurar o evento `merge_group` antes de exigir esse fluxo na fila. Documentação: [proteção de branches no GitHub](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches).

O build do frontend é executado no job anterior como validação; o Playwright ainda gera seu próprio build com as variáveis E2E. Artefatos do build de produção não são reutilizados como frontend de teste.
