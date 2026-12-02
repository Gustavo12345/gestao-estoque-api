/**
 * Camada de acesso à API (Fetch API). A interface nunca fala com o banco:
 * toda leitura e escrita passa por requisições HTTP ao backend.
 */
class ApiError extends Error {
  /**
   * @param {number} status  código HTTP (0 = sem conexão com a API)
   * @param {string} message mensagem amigável para exibir ao usuário
   * @param {Object<string,string>} fields erros por campo (HTTP 400)
   */
  constructor(status, message, fields = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

async function requisicao(metodo, caminho, corpo) {
  const opcoes = { method: metodo, headers: { Accept: "application/json" } };
  if (corpo !== undefined) {
    opcoes.headers["Content-Type"] = "application/json";
    opcoes.body = JSON.stringify(corpo);
  }

  let resposta;
  try {
    resposta = await fetch(window.API_BASE_URL + caminho, opcoes);
  } catch (e) {
    throw new ApiError(0,
      "Não foi possível conectar à API em " + window.API_BASE_URL +
      ". Verifique se o backend está em execução.");
  }

  if (resposta.status === 204) return null;

  let dados = null;
  try { dados = await resposta.json(); } catch (e) { /* corpo vazio ou não JSON */ }

  if (resposta.ok) return dados;

  // Backend devolve {"erro": "..."} ou {"campo": "mensagem", ...} (validação)
  if (resposta.status === 400 && dados && !dados.erro) {
    throw new ApiError(400, "Corrija os campos destacados.", dados);
  }
  if (resposta.status === 400) throw new ApiError(400, dados.erro);

  const mensagem = (dados && dados.erro) ||
    (resposta.status >= 500 ? "Erro interno do servidor. Tente novamente." : "Falha na requisição (HTTP " + resposta.status + ").");
  throw new ApiError(resposta.status, mensagem);
}

const api = {
  listarProdutos: () => requisicao("GET", "/produtos"),
  criarProduto: (p) => requisicao("POST", "/produtos", p),
  atualizarProduto: (id, p) => requisicao("PUT", "/produtos/" + id, p),
  excluirProduto: (id) => requisicao("DELETE", "/produtos/" + id),

  listarCategorias: () => requisicao("GET", "/categorias"),
  criarCategoria: (c) => requisicao("POST", "/categorias", c),
  atualizarCategoria: (id, c) => requisicao("PUT", "/categorias/" + id, c),
  excluirCategoria: (id) => requisicao("DELETE", "/categorias/" + id),
};
