# Arquitetura frontend

## Organização

- `src/routes/` contém os módulos de rota e as telas específicas de cada rota. Use o prefixo `-` em arquivos e diretórios auxiliares exclusivos da rota para excluí-los da geração de rotas.
- Os layouts de grupo ficam em `src/routes/_public/route.tsx` e `src/routes/_private/route.tsx`. O layout privado já renderiza o `<main>`; as telas com layout de página envolvem seu conteúdo em `PageContainer` (ver [Layout de páginas](ui-and-styling.md#layout-de-páginas)).
- `src/components/` contém componentes reutilizáveis entre telas. Os campos de formulário ficam em `src/components/fields/`, montados a partir dos primitivos de `src/components/primitives/` (ver [Campos de formulário](ui-and-styling.md#campos-de-formulário)).
- `src/lib/` contém acesso a dados, schemas e funções compartilhadas, incluindo o cliente HTTP Ky e o `ApiError`.
- Schemas de formulário ficam nos `-components` da rota (por exemplo, `transaction-form.ts`); os `contracts.ts` dos serviços guardam somente os contratos da API.

## Rotas e carregamento

- Use o roteamento baseado em arquivos do TanStack Router: `createRootRoute` em `__root.tsx` e `createFileRoute` nos demais módulos de rota.
- Rotas são privadas por padrão. Uma rota nova entra em `_private`; ela só fica em `_public` quando for explicitamente pública. `/login` e `/cadastro` pertencem a `_public`; a rota `/` fica fora dos grupos e redireciona para `/login`; o fallback 404 fica na raiz.
- O code splitting é automático por rota. Os grupos organizam layouts e não exigem um chunk único por grupo. O router usa preloading por intenção (`defaultPreload: "intent"`). A composição exata dos chunks deve ser verificada no build.
- Declare somente as opções necessárias à rota. Aproveite os boundaries de carregamento, erro e página não encontrada compartilhados na raiz e nos layouts; especialize-os quando necessário.
- Mantenha `PublicLayout` e `PrivateLayout` síncronos; cada layout hospeda seu `Outlet` e o limite de `Suspense` com `LoadingPage` como fallback.
- Use o `Link` compartilhado de `src/components/Link.tsx` para navegação interna tipada.

## Estado na URL e dados

- Mantenha na URL o estado da tela que precisa ser compartilhado ou restaurado, validando os search params com `validateSearch`. Use `loaderDeps` somente para valores que afetam os dados carregados. No resumo, o mês afeta o loader; os demais filtros são aplicados localmente.
- Use os loaders para garantir as consultas necessárias à entrada da rota com `context.queryClient.query(queryOptions)`. Não sobrescreva `staleTime` no loader: a política de cache fica nas query options. As telas devem ler os dados com `useSuspenseQuery(...)`, deixando cache, deduplicação e atualização sob responsabilidade do TanStack Query.
- Mantenha `queryOptions` e query keys próximas dos serviços de domínio em `src/services/<domínio>/queries.ts`. Toda variável usada pela função de consulta deve estar na query key, e a função deve encaminhar o `signal` recebido pelo TanStack Query ao serviço HTTP.
- Política de cache: contas e categorias usam `staleTime` de 5 minutos; transações e orçamentos usam 30 segundos. O retry do `QueryClient` fica desligado, porque a política de retry HTTP fica centralizada no Ky.
- Após uma operação mutável, use `useMutation` e invalide a query do domínio com `queryClient.invalidateQueries(...)`. Não use `router.invalidate()` para substituir a invalidação do estado de servidor.
- Mantenha `PrivateLayout` sem guard de sessão: a API valida a sessão. O grupo `_private` organiza as telas e não comprova autenticação.

O `QueryClient` único é criado em `src/main.tsx`, fornecido pelo `QueryClientProvider` e exposto ao Router pelo contexto tipado da raiz. O projeto é uma SPA Vite; por isso, não usa o adaptador SSR do TanStack Router Query.

## Integrações HTTP

- Serviços ficam por domínio em `src/services/<domínio>/`, com `api.ts`, `contracts.ts` e, quando houver consultas, `queries.ts`. O cliente Ky em `src/lib/api.ts` é a infraestrutura compartilhada.
- Requests e responses são validados na fronteira por schemas Zod, com tipos inferidos desses schemas.
- Erros são normalizados em `ApiError` (`src/lib/api-errors.ts`) a partir do Problem Details do backend, incluindo erros HTTP, de rede, timeout e de contrato. Cancelamentos continuam sendo cancelamentos.
- Nomes de operação seguem o domínio e a rota HTTP, como `postLogin` e `getCategorias`, para facilitar a comparação com o Swagger.
- Retries são conservadores: não há retry automático de `POST`, `PUT` nem `DELETE`. Com Versão de edição, repetir um `PUT` ou `DELETE` só produziria conflito. O login é a exceção, porque repeti-lo só valida as credenciais de novo e emite outra sessão.
- A API entra em repouso quando fica ociosa. Por isso, consultas e login são repetidos por até 60 segundos no total, com intervalos de 1 a 3 segundos, somente em `502`, `503`, `504`, falha de rede e timeout. Sem conexão no dispositivo, não há repetição. Essa política (`wakeUpPolicy`) fica em `src/lib/api.ts`.
- `wakeUpApi()` aguarda a API sair do repouso com uma consulta sem cookies nem hooks de sessão. O layout público a chama ao ser aberto, e o cadastro a aguarda antes de enviar o `POST` uma única vez. As demais operações mutáveis não a utilizam e ainda podem falhar com a API em repouso.
- A autenticação usa cookie com `credentials: "include"`; o JavaScript não lê cookies nem infere cabeçalhos. O token CSRF é salvo após o login, enviado no cabeçalho `X-CSRF-Token` em métodos mutáveis (exceto nas requisições públicas de autenticação) e limpo quando a API responde `401`. O cliente redireciona para `/login` nesse caso, fora das rotas públicas.

## Transações

- A consulta de transações usa o serviço de domínio em `src/services/transactions/`, com contratos Zod e cache no TanStack Query. A requisição envia somente o período (`yyyy-MM`), que vem dos search params pelo `loaderDeps`.
- Contas, categorias e busca por texto são aplicadas localmente. A opção "Todas as contas" não é enviada à API.
- Os filtros da tela de transações ficam em um store Zustand persistido em `localStorage`, separado dos filtros do resumo. Login e cadastro limpam o store para os padrões. O mês de Transações, Orçamentos e Resumo fica em `month` nos search params; sem mês explícito, usa o mês atual. Fora da URL, o mês fica no store Zustand `src/stores/selected-month.ts`, em memória e sem persistência: o layout privado o sincroniza com o `month` da rota ativa, e os links de navegação e a marca o usam, para que o mês atravesse telas sem mês. Logout zera o store, e um `month` explícito na URL sempre vence.
- A busca por texto usa debounce de 300 ms. Seleções de conta, categoria e saldo anterior são aplicadas imediatamente.
- A API retorna valores assinados; `tipo` é nulo nas transferências. Transferências têm categoria nula; a origem `TRANSFERENCIA` aparece como a categoria "Transferência". As origens `TRANSACAO_RECORRENTE` e `PARCELA` são sinalizadas com ícone de recorrência. `SALDO_INICIAL_CONTA` é preservada na tabela como saldo inicial.
- Cada item é identificado na listagem por `chaveItem`. Edição e exclusão de transação simples ou ocorrência usam a Chave de edição (`chaveEdicao`) e a Versão de edição (`versaoEdicao`) da última leitura ou escrita; a chave é opaca e não é validada como UUID. Ocorrências de série enviam o escopo (`SOMENTE_ESTA` ou `ESTA_E_AS_PROXIMAS`), definido em `escoposDisponiveis`. Transferências são editadas e excluídas pelo `operacaoId`. Os erros de concorrência e de série (`VERSAO_DESATUALIZADA`, `RECURSO_NAO_ENCONTRADO`, `OCORRENCIA_EFETIVADA_APOS_CORTE`, `SEGMENTO_NAO_ATUAL`) têm mensagem orientativa em `getGuidedApiErrorMessage`.
- O saldo de abertura vem de `saldosAberturaPorConta`, com o saldo de cada conta consultada, inclusive inativas e zeradas. O `saldoAbertura` agregado está depreciado e não é usado. O saldo de abertura aparece como saldo anterior em bloco separado quando "Incluir saldo anterior" está ativo.
- Indicadores e acumulados usam os itens visíveis. Recorte por categoria ou busca, mesmo combinado com contas, faz o cenário começar em zero, é apresentado como projeção do recorte e deixa o controle "Incluir saldo anterior" indisponível. Filtro só por contas usa como base a soma dos saldos de abertura das contas selecionadas (todas, sem seleção), com o controle ativo; sem o controle, o cálculo parte de zero.
- O card de saldos destaca o Saldo de hoje no mês atual, calculado no frontend a partir do saldo de abertura mais os itens visíveis com data financeira até hoje, independentemente da situação. Nos demais meses, destaca o Saldo projetado. Com recorte de categoria ou busca, ou sem o saldo anterior, o cálculo parte de zero, como a projeção.
- A configuração do card de saldos (indicadores visíveis, separação dos cartões e contas marcadas como cartão) fica em um store Zustand próprio, persistido em `localStorage` (`src/stores/summary-preferences.ts`). Login e cadastro não a limpam. Cada mudança é salva na hora; se a gravação falhar, o store volta ao último estado salvo e a tela avisa.
- Com "Separar cartões do saldo" ativo, o destaque ganha "No banco e carteira" e "Nos cartões", que sempre somam o total. Os cartões são as contas marcadas que estão no filtro de contas. Com saldo anterior e sem recorte, o total é Disponível real no mês atual. Sem saldo anterior, ou com recorte de categoria ou busca, o cálculo parte de zero: os cartões somam só os itens visíveis e não o saldo de abertura. Nesses casos, o destaque mantém "Acumulado até hoje" ou "Projeção do recorte" e "Saldo projetado" em outros meses. A separação só não aparece quando a opção está desligada ou nenhuma conta de cartão está considerada.
- A tabela de transações é mobile first: em telas pequenas, cada linha se reorganiza como um bloco legível, sem rolagem horizontal.
- O resumo (`/summary`) deriva tudo das transações do mês e dos cinco meses anteriores, sem endpoint próprio. A derivação fica em módulos puros dentro de `-components/`: `summary-model.ts` (lançamentos, árvore de categorias, regras de raiz única e de "Outras"), `summary-view.ts` (cores, agrupamentos e nível aberto) e `summary-graph.ts` (grafo do Sankey). Contas e "Só efetivado" são aplicados localmente, sem nova consulta. Categoria aberta e lado (`category`, `side`) ficam na URL: abrir e subir empilha histórico, e trocar mês, contas ou efetivado substitui a entrada atual.

## Orçamentos

- O serviço fica em `src/services/budgets/`: `getOrcamentos`, `postOrcamento`, `putOrcamento`, `deleteOrcamento` e `getOrcamentoPeriodos`, com contratos Zod. `getOrcamento` existe no serviço, mas nenhuma tela o usa, porque não há rota de detalhe.
- A tela `/budgets` é a única rota do domínio. O mês de referência fica em `month` nos search params, validado com `validateSearch` (ausente ou inválido cai no mês atual, como em Transações). O `loaderDeps` repassa esse mês ao loader, que garante a lista de orçamentos do mês e a lista de categorias completa (ativas e inativas), para exibir associações já inativadas. A tela lê com `useSuspenseQuery`. Trocar o mês navega com o novo `month`, como em Transações.
- A lista é enviada à API como `mes` (`yyyy-MM`), e a chave da consulta inclui o mês: `[...budgetsQueryKey, "list", { mes }]`. Cada orçamento traz em `periodoReferencia` o período que contém o mês selecionado; um orçamento que ainda não começou nesse mês retorna o primeiro período. O badge "Começa em" compara `mesInicial` com o mês selecionado, não com o mês atual. A lista não depende do mês; só o período muda.
- Não há rota de detalhe. Cadastro, edição, exclusão e histórico são modais. Os controles do histórico (`ate` e `quantidade`) ficam no estado local do modal, não na URL: o histórico é apenas uma consulta sobre a definição atual do orçamento. `ate` começa no mês selecionado na tela e pode ser alterado dentro do modal.
- O cache usa `staleTime` de 30 segundos, como as transações, porque o consumo depende delas. A chave do histórico inclui `ate` e `quantidade`. Toda mutação de orçamento invalida `budgetsQueryKey`, o que cobre todos os meses da lista. As mutações de transação ainda não invalidam os orçamentos: após uma alteração de transação, o consumo só é atualizado quando o cache vence e a consulta roda de novo, na montagem ou no foco da janela.
- Categorias: só categorias ativas podem ser adicionadas. Uma associação já existente e depois inativada permanece na lista, marcada como "inativa". Escolher uma categoria inclui as descendentes: as que já estavam escolhidas saem da lista com aviso, e as descendentes de uma categoria escolhida ficam desabilitadas.
- O formulário guarda o mês inicial em `yyyy-MM` e o converte para `Temporal.PlainYearMonth` só na fronteira do `MonthYearFilter`. Erros de campo do Problem Details são aplicados ao campo correspondente (`mesesPorPeriodo` vai para "Meses por período"); os demais aparecem no topo do modal.
- O item "Orçamentos" do cabeçalho privado fica ao lado de "Transações".
