# Gestão de Estoque — API REST Relacional + Interface Gráfica

Trabalho Prático 2 de Desenvolvimento de Sistemas. É a evolução do Trabalho 1 (API REST de produtos com uma única tabela): agora o sistema tem **duas entidades relacionadas** (`Categoria` e `Produto`), persistência com **chave estrangeira**, CRUD completo e uma **interface web** que consome a API exclusivamente por HTTP.

Tema escolhido: **Gestão de Estoque**.

## Estrutura do repositório

```
gestao-produtos/
├── backend/    # API Spring Boot (Java 17, Spring Web, Spring Data JPA, Validation, H2)
│   └── src/main/java/br/com/trabalho/gestaoprodutos/
│       ├── model/        # entidades JPA (Categoria, Produto)
│       ├── repository/   # JpaRepository
│       ├── service/      # regras de negócio
│       ├── controller/   # @RestController
│       ├── dto/          # objetos de entrada/saída + validações
│       ├── exception/    # exceções e tratamento global de erros
│       └── config/       # CORS e carga inicial de dados
└── frontend/   # Interface web (HTML5 + CSS3 + JavaScript puro com Fetch API)
    ├── index.html
    ├── css/style.css
    └── js/ (config.js, api.js, app.js)
```

## Como executar

### 1. Backend (API)
Requisitos: Java 17+ e Maven 3.6+.

```bash
cd backend
mvn spring-boot:run
```

A API sobe em `http://localhost:8080`. Ao iniciar, o Hibernate cria as tabelas e a chave estrangeira automaticamente, e uma carga inicial (4 categorias e 4 produtos) é inserida para demonstração.

### 2. Interface gráfica (frontend)
Com a API rodando, basta abrir `frontend/index.html` no navegador (duplo clique). Se preferir servir por HTTP:

```bash
cd frontend
python3 -m http.server 5500
# abra http://localhost:5500
```

O endereço da API está em `frontend/js/config.js` (`http://localhost:8080/api`). O backend libera CORS para o frontend (`config/CorsConfig.java`).

## Entidades e relacionamento

**1 Categoria possui N Produtos** — cada Produto pertence a exatamente uma Categoria.

**Categoria** (`categorias`)

| Campo | Tipo | Regra |
|---|---|---|
| id | Long | PK gerada automaticamente |
| nome | String | Obrigatório, até 60 caracteres, único (sem diferenciar maiúsculas) |

**Produto** (`produtos`)

| Campo | Tipo | Regra |
|---|---|---|
| id | Long | PK gerada automaticamente |
| nome | String | Obrigatório, até 100 caracteres |
| preco | Double | Obrigatório, maior que zero |
| quantidadeEstoque | Integer | Obrigatório, maior ou igual a zero |
| categoria_id | Long (FK → categorias.id) | Obrigatória (`@ManyToOne(optional = false)`) |
| dataCriacao | LocalDateTime | Preenchida automaticamente |

Mudança em relação ao Trabalho 1: o campo texto `categoria` do produto foi substituído pela relação com a entidade `Categoria`.

No JSON de listagem, a categoria vem aninhada no produto. A consulta usa `JOIN FETCH`, trazendo produtos e categorias em um único SELECT.

## Rotas da API

### Produtos (CRUD completo)

| Método | Endpoint | Descrição | Sucesso | Erros |
|---|---|---|---|---|
| GET | `/api/produtos` | Lista produtos com a categoria | 200 | — |
| GET | `/api/produtos/{id}` | Busca um produto | 200 | 404 |
| POST | `/api/produtos` | Cadastra produto | 201 | 400 |
| PUT | `/api/produtos/{id}` | Atualiza produto | 200 | 400, 404 |
| DELETE | `/api/produtos/{id}` | Exclui produto | 204 | 404 |

### Categorias

| Método | Endpoint | Descrição | Sucesso | Erros |
|---|---|---|---|---|
| GET | `/api/categorias` | Lista categorias (ordem alfabética) | 200 | — |
| GET | `/api/categorias/{id}` | Busca uma categoria | 200 | 404 |
| POST | `/api/categorias` | Cadastra categoria | 201 | 400, 409 |
| PUT | `/api/categorias/{id}` | Renomeia categoria | 200 | 400, 404, 409 |
| DELETE | `/api/categorias/{id}` | Exclui categoria | 204 | 404, **409** se houver produtos vinculados |

### Exemplos de JSON

**POST /api/produtos** — corpo da requisição:
```json
{ "nome": "Headset USB", "preco": 159.90, "quantidadeEstoque": 8, "categoriaId": 1 }
```

Resposta `201 Created` (categoria aninhada):
```json
{
  "id": 5,
  "nome": "Headset USB",
  "preco": 159.9,
  "quantidadeEstoque": 8,
  "dataCriacao": "2026-12-02T10:15:30.123456",
  "categoria": { "id": 1, "nome": "Periféricos" }
}
```

**POST /api/categorias**
```json
{ "nome": "Acessórios" }
```
Resposta `201 Created`: `{ "id": 5, "nome": "Acessórios" }`

### Erros

| Situação | Status | Corpo |
|---|---|---|
| Campos inválidos | 400 | `{"nome":"O nome é obrigatório.","preco":"O preço deve ser maior que zero."}` |
| `categoriaId` ausente | 400 | `{"categoriaId":"A categoria é obrigatória."}` |
| `categoriaId` inexistente | 400 | `{"categoriaId":"A categoria informada não existe."}` |
| JSON malformado / tipo errado | 400 | `{"erro":"Corpo da requisição inválido. ..."}` |
| Recurso não encontrado | 404 | `{"erro":"Produto 999 não encontrado."}` |
| Categoria duplicada | 409 | `{"erro":"Já existe uma categoria chamada \"Periféricos\"."}` |
| Excluir categoria com produtos | 409 | `{"erro":"Não é possível excluir a categoria \"Periféricos\": há 2 produto(s) vinculado(s) a ela."}` |

O arquivo `backend/requisicoes.http` reúne todas as requisições acima para testar no VS Code, IntelliJ, Postman ou Insomnia.

## Interface gráfica

- **Listagem de produtos:** tabela com ID, produto, **categoria (dado da tabela relacionada)**, preço, estoque e data. Estoque ≤ 5 recebe o aviso “Baixo”, e 0 recebe “Zerado”. Há busca por nome ou categoria.
- **Cadastro/edição:** formulário em janela modal. O campo **Categoria é um `<select>` alimentado por `GET /api/categorias`** a cada abertura do formulário.
- **Exclusão:** botão em cada linha, com confirmação.
- **Categorias:** aba própria para listar, criar, renomear e excluir. A coluna “Produtos” mostra quantos produtos usam cada categoria.
- **Erros tratados na tela:**
  - validação no navegador com mensagens por campo, antes de enviar;
  - erros `400` do backend exibidos junto ao campo correspondente;
  - `409` (nome duplicado ou categoria em uso) exibido em aviso, sem quebrar a tela;
  - API fora do ar: indicador “API indisponível” e aviso explicando o problema;
  - botões ficam desabilitados durante o envio, evitando duplo clique.

## Banco de dados H2

Banco em memória, recriado a cada execução. Console em `http://localhost:8080/h2-console`:

- JDBC URL: `jdbc:h2:mem:produtosdb`
- User Name: `sa`
- Password: vazio

## Tecnologias

Java 17, Spring Boot 3.3, Spring Web, Spring Data JPA, Jakarta Bean Validation, H2, Maven, HTML5, CSS3 e JavaScript (Fetch API).
