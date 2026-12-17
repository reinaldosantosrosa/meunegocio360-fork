# MeuNegocio360 — frontend

Frontend do MeuNegocio360 em React 19, Vite e Bootstrap 5.

## Desenvolvimento local

Na raiz do repositório, configure as variáveis conforme `.env.example` e inicie o backend Núcleo. Em seguida:

```powershell
cd meunegocio360-js
npm install
npm run dev
```

O Vite encaminha `/api` para `http://localhost:8080`; o frontend usa a URL relativa `/api/v1` para manter as chamadas na mesma origem. Variáveis `VITE_*` são públicas e não podem conter segredos.

## Comandos

```powershell
npm run lint
npm run format
npm run build
```

O fluxo de login e as convenções de interface estão especificados em [`RF-FE-001.md`](../docs/requisitos/frontend/RF-FE-001.md). Os requisitos gerais estão em [`GERAIS.md`](../docs/requisitos/GERAIS.md).

## Empresa, navegação e acesso

O fluxo de cadastro inicial, consulta, edição e situação da empresa, assim como
as guardas de rota, está descrito em
[`RF-FE-002.md`](../docs/requisitos/frontend/RF-FE-002.md). O contrato HTTP é
definido por [`RF-BE-002.md`](../docs/requisitos/backend/RF-BE-002.md), e a
paleta e os requisitos de acessibilidade estão em
[`RNF-FE.md`](../docs/requisitos/frontend/RNF-FE.md).

O menu exibe os destinos implementados conforme o perfil. Em telas grandes, a
marca fica à esquerda dos itens; em telas móveis, fica centralizada entre o
botão de menu e o ícone visual de pesquisa, que ainda não executa uma busca.

O menu responsivo, o foco na troca de rota e o rodapé compartilhado seguem
[`RF-FE-006.md`](../docs/requisitos/frontend/RF-FE-006.md). Os destinos e perfis
ficam centralizados em `src/app/navigation.js` e
`src/shared/lib/accessProfiles.js`; somente rotas implementadas são exibidas.
O rodapé aparece nas telas autenticadas e no login, com o ano atual e ação
acessível para voltar ao topo. A navegação autenticada inclui skip link,
estado ativo perceptível sem depender de cor e comportamento de teclado.

### Verificações manuais — RF-FE-006

1. **Perfis, item ativo e empresa ausente:** com empresa ativa, entre como
   `OPERADOR_FINANCEIRO` e confirme em 1280 px que aparecem Início, Fornecedores
   e Empresa, nessa ordem, sem Clientes. Abra `/fornecedores/novo` e confirme
   `aria-current="page"`, negrito e barra inferior no item Fornecedores. Repita
   com `ADMIN` e confirme todos os destinos implementados. Abra o menu da conta
   e confira nome completo, perfil, empresa e Sair; use Escape e confira o foco
   no botão. Com nome de empresa de 150 caracteres, confirme a reticência na
   barra, o nome completo no menu e nenhuma rolagem horizontal. Sem empresa
   ativa, confirme que o administrador vê somente Cadastrar empresa e que o
   operador não vê itens de navegação.
2. **Menu móvel e teclado:** em 360 px, confirme hambúrguer, marca centralizada,
   ícone de pesquisa não focável e ausência de rolagem horizontal. Abra o menu,
   verifique `aria-expanded="true"`, percorra itens e conta com Tab, feche com
   Escape e confirme o foco no hambúrguer. Reabra, toque fora e confirme o
   fechamento; depois navegue para Clientes e confira fechamento, foco no
   conteúdo e rolagem ao topo. Mude apenas a query string e confirme que foco e
   rolagem não mudam. Aumente a janela para 1280 px e confirme o menu expandido
   sem estado preso.
3. **Skip link e rodapé:** em `/login`, confirme o cartão centralizado e o
   rodapé com o ano atual no fim da janela. Na tela autenticada, use Tab para
   revelar e ativar “Ir para o conteúdo principal”; confirme um `header`, o nav
   “Navegação principal”, um `main`, um `footer` e um `h1`. Em uma página curta e
   em uma lista longa, confira a posição do rodapé. Ative “Voltar ao topo” e
   confirme que a página rola ao início e o foco retorna à marca; repita com
   movimento reduzido habilitado para confirmar rolagem instantânea. Durante
   “Verificando sua sessão...”, confirme que o rodapé não aparece.

### Verificações manuais no navegador

Use os usuários de desenvolvimento definidos pelo backend e mantenha os
segredos nos arquivos/variáveis locais, sem registrá-los neste documento.

1. **ADMIN — cadastro e manutenção:** com nenhuma empresa ativa, entre como
   administrador e confirme o redirecionamento para `/empresa/cadastro`.
   Envie o CNPJ inválido `11.222.333/0001-80` e confirme o erro sem requisição;
   depois cadastre com `11.222.333/0001-81`, confira o envio somente de dígitos,
   o aviso de sucesso e o nome na barra. Edite o nome fantasia, confira a
   confirmação de atualização, inative e cancele uma vez; confirme que cancelar
   não altera o estado. Inative novamente, recarregue `/empresa/cadastro`,
   localize a empresa na lista paginada de inativas e reative-a.
2. **OPERADOR_COMERCIAL — empresa ausente:** sem empresa ativa, entre como
   operador comercial. Confirme a mensagem **Aguardando o cadastro da empresa**,
   tente abrir `/` e `/empresa/cadastro` diretamente e verifique que nenhuma
   tela de negócio é exibida e que o cadastro é negado.
3. **OPERADOR_FINANCEIRO — consulta e responsividade:** com empresa ativa, abra
   `/empresa` e confirme que os dados são somente leitura e que não há ações de
   edição ou situação. Em viewport desktop, confirme a marca à esquerda do
   menu; em viewport de 360 px, confirme a marca centralizada entre menu e
   pesquisa visual, navegue por teclado e verifique que não há rolagem
   horizontal.

Com nenhuma empresa ativa, o cadastro usa o endpoint administrativo paginado
`GET /api/v1/empresa/inativas` para localizar empresas históricas e permitir
reativá-las mesmo após recarregar a página. O contrato está documentado em
[`RF-BE-002.md`](../docs/requisitos/backend/RF-BE-002.md).

## Clientes

Cadastro, consulta, busca, filtros, paginação, edição, situação e exclusão de
clientes seguem [`RF-FE-003.md`](../docs/requisitos/frontend/RF-FE-003.md) e o
contrato da API em
[`RF-BE-003.md`](../docs/requisitos/backend/RF-BE-003.md). A lista e o seletor
reutilizável usam busca paginada no servidor; filtros e página permanecem na
URL. A rota de demonstração do `ClienteSelect` existe somente no modo de
desenvolvimento: `/dev/cliente-select`.

### Verificações manuais no navegador

1. **Busca, filtros e paginação:** entre como `OPERADOR_COMERCIAL` ou `ADMIN`,
   abra `/clientes`, pesquise um nome com acentos e parte de um CPF/CNPJ,
   confirme o debounce de 400 ms e que `q` permanece na URL após recarregar.
   Troque Situação entre **Ativos**, **Inativos** e **Todos**, navegue entre
   páginas, e teste busca sem resultados e **Limpar filtros**. Como
   `OPERADOR_FINANCEIRO`, confirme que `/clientes` mostra **Acesso negado**.
2. **Cadastro e edição:** crie pessoa física com CPF válido e pessoa jurídica
   com CNPJ válido; confira a máscara na tela e os dígitos sem máscara nas
   requisições. Tente documento inválido e duplicado, alterne o tipo de pessoa
   com um documento preenchido e confirme que ele é limpo com aviso; depois
   edite nome/telefone e verifique a mensagem de sucesso.
3. **Situação, exclusão e seletor:** inative um cliente e confirme a ação; ele
   deve sair de **Ativos** e aparecer em **Inativos**, de onde pode ser
   reativado. Exclua um cliente sem histórico; para um cliente com histórico,
   confirme que o modal informa o motivo e oferece **Inativar cliente**. Em
   `/dev/cliente-select`, busque por nome/documento e selecione uma sugestão
   ativa com setas e `Enter`; confira também `Escape` e `Tab`.

## Vendas

O registro de vendas segue [`RF-FE-007.md`](../docs/requisitos/frontend/RF-FE-007.md)
e o contrato da API em
[`RF-BE-007.md`](../docs/requisitos/backend/RF-BE-007.md). A funcionalidade
oferece listagem com filtros persistidos na URL, rascunhos editáveis, totalização
monetária inteira, confirmação com parcelas, detalhe, histórico e cancelamento.
O menu e as rotas são restritos a `ADMIN` e `OPERADOR_COMERCIAL`; o acesso do
backend continua sendo a autoridade de autorização, conforme RNF-FE-13 e
RNF-FE-16.

### Verificações manuais no navegador — RF-FE-007

1. **ADMIN — cálculo, confirmação e contas a receber:** abra `/vendas/nova`,
   selecione um cliente ativo e adicione dois itens. Use quantidade `2,5` e
   preço `89,90` para verificar `R$ 224,75`; teste também quantidade `1,5` e
   preço `0,05`, que deve resultar em `R$ 0,08`. Salve como rascunho e confira
   no painel de rede que quantidades e preços são decimais em string e que
   nenhum total é enviado. Confirme com 3 parcelas e primeiro vencimento não
   anterior à venda; confira o número da venda, os valores e vencimentos
   retornados pelo servidor e os links para as contas a receber.
2. **OPERADOR_COMERCIAL — consulta, edição e cancelamento:** na lista
   `/vendas`, filtre por status, cliente e período; confirme que os parâmetros
   permanecem na URL após recarregar. Abra um rascunho, altere-o e confirme a
   persistência; teste também excluir um rascunho. Em uma venda confirmada,
   cancele informando um motivo com pelo menos 5 caracteres e confira o status,
   a faixa com motivo e autor, o histórico e a ausência de links financeiros.
   Se houver uma conta a receber paga, confirme que a API bloqueia o
   cancelamento e que a mensagem específica mantém o modal aberto.
3. **OPERADOR_FINANCEIRO — restrição de acesso e responsividade:** confirme que
   o menu não exibe **Vendas** e que abrir `/vendas` diretamente mostra
   **Acesso negado**. Repita em viewport de 360 px com navegação por teclado:
   os campos devem ter rótulos e mensagens acessíveis e a tabela de itens deve
   se adaptar sem rolagem horizontal da página.
