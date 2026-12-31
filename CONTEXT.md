# Economize frontend

Vocabulário compartilhado para a integração do frontend com a API do Economize e para distinguir dados reais do backend de dados demonstrativos da interface.

## Integração com a API

**API do Economize**:
A API HTTP que fornece os dados persistidos e valida as operações financeiras do produto.
_Evitar_: backend, servidor, API externa

**API em repouso**:
Estado em que a API do Economize foi suspensa por ociosidade e só volta a responder algum tempo depois de receber uma nova requisição.
_Evitar_: API fora do ar, backend desligado, servidor caído

**Contrato da API**:
Conjunto acordado de requisições, respostas, status HTTP e problemas que define como o frontend conversa com a API do Economize.
_Evitar_: formato do endpoint, modelo HTTP

**Problema da API**:
Resposta estruturada que explica por que a API recusou ou não conseguiu concluir uma requisição, seguindo o formato Problem Details do produto.
_Evitar_: erro genérico, mensagem de erro

**Código do problema**:
Identificador estável extraído do final do campo `type` de um Problema da API, como `DADOS_INVALIDOS` ou `CREDENCIAIS_INVALIDAS`.
_Evitar_: código HTTP, status do erro

**Erro de campo**:
Detalhe de um Problema da API associado a um campo específico da requisição, com `field` e `detail`.
_Evitar_: erro de formulário, validação local

**Sessão**:
Estado de autenticação mantido pela API por meio dos cookies de autenticação e CSRF do usuário.
_Evitar_: token no frontend, estado logado

**Operação mutável**:
Requisição que cria, altera ou remove dados persistidos e, por isso, exige a proteção CSRF prevista pelo contrato da API.
_Evitar_: requisição de escrita, comando

**Estado de servidor**:
Dados persistidos pela API do Economize que o frontend mantém com ciclo próprio de cache, atualização e invalidação; filtros na URL e estado de modal não fazem parte dele.
_Evitar_: estado global, estado da tela

**Consulta do recurso**:
Definição tipada de como um recurso da API é identificado, carregado e mantido no cache do TanStack Query, incluindo todas as variáveis que alteram seu resultado.
_Evitar_: fetch da tela, cache sem chave

**Invalidação da consulta**:
Operação que marca consultas afetadas por uma operação mutável como obsoletas para que o TanStack Query atualize os dados ativos.
_Evitar_: recarregar a página, invalidar a rota inteira

## Transações e séries

**Transação simples**:
Receita ou despesa única, sem repetição.
_Evitar_: lançamento avulso, transação comum

**Transferência**:
Movimento de valor entre duas contas do usuário, com um débito em uma conta e um crédito na outra, de mesma data, valor e situação; não tem categoria nem repetição.
_Evitar_: transação entre contas

**Série**:
Conjunto de ocorrências geradas por uma repetição a partir da data financeira da primeira ocorrência.
_Evitar_: recorrência (como nome da série), grupo, lançamento recorrente

**Ocorrência**:
Cada lançamento de uma série em uma data; é virtual enquanto apenas segue a regra e individualizada depois de alterada ou efetivada, continuando na série.
_Evitar_: instância, item da recorrência

**Ocorrência protegida**:
Ocorrência individualizada ou efetivada que alterações em lote não mudam.
_Evitar_: ocorrência travada, exceção

**Repetição**:
Configuração que define a cadência de uma série: frequência, intervalo, ancoragem e término.
_Evitar_: regra, RRULE, recorrência

**Ancoragem**:
Critério que posiciona cada ocorrência no mês: o mesmo dia do mês da primeira ocorrência ou o mesmo N-ésimo dia útil.
_Evitar_: política de data, dia fixo

**Dia útil**:
Dia de segunda a sexta-feira; feriados não são considerados.
_Evitar_: dia comercial

**Término**:
Forma como uma série acaba: nunca, em uma data, após um número de ocorrências ou ao fim das parcelas.
_Evitar_: fim da recorrência, limite

**Parcelamento**:
Série cujo término é por parcelas numeradas, com valor por parcela e total de parcelas definidos.
_Evitar_: compra parcelada, tipo de operação

**Parcela**:
Ocorrência numerada de um parcelamento, exibida como "parcela X de Y".
_Evitar_: prestação

**Escopo de edição**:
Alcance de uma alteração ou exclusão de ocorrência: "Somente esta" ou "Esta e as próximas".
_Evitar_: modo de edição, alcance

**Chave de edição**:
Identificador opaco que a API fornece para editar ou excluir uma transação simples ou ocorrência.
_Evitar_: ID da transação, ID da ocorrência

**Versão de edição**:
Marca opaca da versão lida de um lançamento; a API recusa a escrita quando o lançamento mudou desde a leitura.
_Evitar_: versão, timestamp, ETag

**Conflito de versão**:
Recusa de uma escrita porque o lançamento foi alterado depois de lido.
_Evitar_: erro de concorrência, edição duplicada

## Saldos

**Saldo**:
Saldo inicial da conta mais todas as movimentações até uma data, planejadas ou efetivadas; para várias contas, é a soma dos saldos delas.
_Evitar_: caixa, dinheiro em conta

**Saldo de abertura**:
Saldo de uma conta imediatamente antes do primeiro dia do período consultado; para várias contas, é a soma dos saldos de abertura delas.
_Evitar_: saldo inicial (é o valor cadastrado na conta), saldo agregado

**Saldo do dia**:
Saldo ao fim de um dia do mês: o saldo de abertura mais tudo o que tem data financeira até aquele dia, inclusive, seja planejado ou efetivado.
_Evitar_: saldo parcial, acumulado do dia

**Saldo de hoje**:
Saldo do dia na data corrente, exibido junto da data; só existe no mês atual e, sem movimentação hoje, repete o do último dia com movimentação.
_Evitar_: saldo atual, saldo do banco

**Disponível real**:
Saldo de hoje quando detalhado em duas partes: o que está no banco e na carteira e o que está nas contas de cartão. O total é o mesmo do Saldo de hoje.
_Evitar_: disponível (é o que sobra de um orçamento), saldo líquido

**Saldo projetado**:
Saldo do dia no último dia do mês consultado.
_Evitar_: saldo final, saldo previsto

## Resumo do mês

**Resumo do mês**:
Indicadores de saldo, entradas e saídas do mês exibidos junto das transações.
_Evitar_: resumo (é a tela de gráficos), painel

**Resumo**:
Tela que explica por gráficos de onde veio e para onde foi o dinheiro do mês selecionado.
_Evitar_: dashboard, relatório, resumo do mês

**Entrada**:
Toda receita do mês, planejada ou efetivada, inclusive reembolsos; transferência não é entrada.
_Evitar_: budget, orçamento (é um limite de gasto), renda

**Resultado**:
Entradas menos saídas do mês; positivo, é a Sobra do mês e, negativo, é o valor Coberto pelo saldo.
_Evitar_: lucro, balanço, saldo

**Sobra do mês**:
Valor em que as entradas superam as saídas do mês.
_Evitar_: economia, disponível (é o que sobra de um orçamento), saldo

**Coberto pelo saldo**:
Valor em que as saídas superam as entradas do mês, pago com saldo que já existia ou que ficou negativo.
_Evitar_: déficit, prejuízo, saldo de abertura

**Saída**:
Toda despesa do mês, planejada ou efetivada, inclusive investimentos registrados como despesa e compras feitas para outras pessoas; transferência não é saída.
_Evitar_: gasto do mês, débito, pagamento

**Reembolso**:
Receita que devolve ao usuário algo que ele pagou, para si ou para outra pessoa; conta como entrada do mês.
_Evitar_: estorno (devolução feita por quem vendeu), cashback

## Orçamentos

**Orçamento**:
Limite de gasto em BRL para uma ou mais categorias, incluindo suas descendentes, que se repete a cada período do orçamento.
_Evitar_: meta, teto, limite da categoria

**Período do orçamento**:
Sequência de N meses consecutivos, de 1 a 12, contada a partir do mês inicial do orçamento; não existe período antes do mês inicial.
_Evitar_: ciclo, competência, frequência

**Período de referência**:
Período do orçamento que contém o mês selecionado na tela de orçamentos (por padrão, o mês atual) ou, quando o orçamento ainda não começou nesse mês, o primeiro período.
_Evitar_: período atual, período corrente

**Realizado**:
Soma das despesas efetivadas das categorias do orçamento no período.
_Evitar_: gasto, pago

**Planejado**:
Soma das despesas planejadas e das ocorrências virtuais das categorias do orçamento no período; compromissos futuros que já reduzem o disponível.
_Evitar_: previsto, pendente

**Consumido**:
Realizado somado ao planejado.
_Evitar_: total gasto, utilizado

**Disponível**:
Limite menos o consumido; fica negativo quando o orçamento é excedido.
_Evitar_: saldo do orçamento, restante, disponível real

**Excedido**:
Condição do período em que o consumido ultrapassa o limite; consumir exatamente o limite não é exceder.
_Evitar_: estourado, negativo

## Dados exibidos

**Dado demonstrativo**:
Valor mantido localmente apenas para compor uma tela ainda não conectada ao recurso correspondente da API.
_Evitar_: mock de produção, dado falso
