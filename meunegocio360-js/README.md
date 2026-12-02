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

## Catálogo

O catálogo de produtos e serviços, as categorias e o seletor reutilizável
seguem [`RF-FE-005.md`](../docs/requisitos/frontend/RF-FE-005.md) e o contrato
de [`RF-BE-005.md`](../docs/requisitos/backend/RF-BE-005.md). A implementação
usa os padrões de layout, guardas e formulários de
[`RF-FE-002.md`](../docs/requisitos/frontend/RF-FE-002.md), e componentes de
listagem e seleção de [`RF-FE-003.md`](../docs/requisitos/frontend/RF-FE-003.md).
Os filtros de lista ficam na URL e a paginação é feita pelo servidor. Preços
são apresentados em BRL e enviados como decimal em string; estoque mínimo não
é exposto. Validações, erros de negócio, navegação por teclado, responsividade
e estados remotos seguem os RNFs destacados no
[`RNF-FE.md`](../docs/requisitos/frontend/RNF-FE.md) e os requisitos gerais em
[`GERAIS.md`](../docs/requisitos/GERAIS.md).

### Verificações manuais no navegador — RF-FE-005

1. **Acesso, lista e filtros:** com empresa ativa, entre como `ADMIN` ou
   `OPERADOR_COMERCIAL` e confirme o item **Catálogo**. Como
   `OPERADOR_FINANCEIRO`, confirme que o item não aparece e que abrir
   `/catalogo` diretamente mostra **Acesso negado**. Com catálogo vazio,
   verifique a mensagem e **Novo item**. Com produtos e serviços cadastrados,
   filtre por tipo, categoria e situação, combine os filtros com uma busca por
   nome ou código e navegue entre páginas; confirme os parâmetros na URL e que
   permanecem após recarregar. Teste também uma busca sem resultados e
   **Limpar filtros**.
2. **Cadastro e manutenção de itens:** cadastre um produto chamado “Mouse sem
   fio” com preço `89,90` e confirme que a requisição envia `89.90`, a unidade
   padrão é `UN` e a lista mostra `R$ 89,90` com o selo **Produto**. Cadastre
   um serviço com preço `150,00` e confira a unidade `H`. Tente preço `-10,00`
   e confirme a mensagem de preço negativo sem requisição; teste também `0` e
   `1.234,5` para conferir `R$ 0,00` e `R$ 1.234,50`. Edite um item e confirme
   que o tipo está desabilitado; depois inative e reative. Confira os erros de
   código duplicado, categoria inválida e conflito de versão quando
   reproduzíveis no backend local; na exclusão com histórico, confirme a
   mensagem e a ação **Inativar item**.
3. **Categorias, seletor e acessibilidade:** crie “Informática” em
   `/catalogo/categorias`, confirme que aparece no filtro e no formulário,
   renomeie-a e tente criar “informatica” para verificar a mensagem de nome
   duplicado. Teste inativação/reativação e, se houver itens vinculados, a
   tentativa de exclusão deve manter a mensagem de categoria em uso e oferecer
   **Inativar categoria**. Em `/dev/item-select`, busque um produto e um
   serviço, selecione com setas e `Enter` e confirme que `tipo="PRODUTO"` não
   sugere serviços. Em viewport de 360 px, percorra filtros, tabela e modal
   somente com teclado; confirme rótulos, mensagens anunciadas, foco no
   primeiro campo inválido e ausência de rolagem horizontal da página.
