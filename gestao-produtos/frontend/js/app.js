/* Interface do sistema de estoque: listagem, cadastro/edição e exclusão. */
(function () {
  "use strict";

  const $ = (sel) => document.querySelector(sel);

  const estado = { produtos: [], categorias: [], editandoProdutoId: null, editandoCategoriaId: null };
  const LIMITE_ESTOQUE_BAIXO = 5;

  const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  const formatarData = (iso) =>
    iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—";

  // ---------- utilidades de DOM ----------
  function el(tag, props = {}, ...filhos) {
    const e = document.createElement(tag);
    Object.entries(props).forEach(([k, v]) => {
      if (k === "class") e.className = v;
      else if (k === "text") e.textContent = v;
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v);
    });
    filhos.forEach((f) => e.append(f));
    return e;
  }

  function toast(mensagem, tipo = "ok") {
    const t = el("p", { class: "toast toast--" + tipo, text: mensagem });
    $("#toasts").append(t);
    setTimeout(() => t.remove(), tipo === "erro" ? 7000 : 3500);
  }

  function ocupado(botao, sim, textoOcupado) {
    if (sim) { botao.dataset.rotulo = botao.textContent; botao.textContent = textoOcupado; }
    else if (botao.dataset.rotulo) { botao.textContent = botao.dataset.rotulo; }
    botao.disabled = sim;
  }

  // ---------- abas ----------
  function selecionarAba(nome) {
    ["produtos", "categorias"].forEach((n) => {
      const ativa = n === nome;
      $("#aba-" + n).setAttribute("aria-selected", String(ativa));
      $("#painel-" + n).hidden = !ativa;
    });
  }
  $("#aba-produtos").addEventListener("click", () => selecionarAba("produtos"));
  $("#aba-categorias").addEventListener("click", () => selecionarAba("categorias"));

  // ---------- status da API ----------
  function definirStatus(online) {
    const s = $("#status-api");
    s.dataset.estado = online ? "online" : "offline";
    s.textContent = online ? "API conectada" : "API indisponível";
  }

  // ---------- carregamento ----------
  async function carregarTudo() {
    try {
      const [categorias, produtos] = await Promise.all([api.listarCategorias(), api.listarProdutos()]);
      estado.categorias = categorias;
      estado.produtos = produtos;
      definirStatus(true);
      renderizarProdutos();
      renderizarCategorias();
    } catch (e) {
      definirStatus(false);
      mostrarVazio("produtos", e.message);
      mostrarVazio("categorias", e.message);
      $("#tbody-produtos").replaceChildren();
      $("#tbody-categorias").replaceChildren();
      toast(e.message, "erro");
    }
  }

  function mostrarVazio(qual, texto) {
    const p = $("#vazio-" + qual);
    p.textContent = texto || "";
    p.hidden = !texto;
  }

  // ---------- categorias: etiqueta colorida ----------
  function etiquetaCategoria(cat) {
    const matiz = (cat.id * 57) % 360;
    const e = el("span", { class: "etiqueta", text: cat.nome });
    e.style.setProperty("--matiz", matiz);
    return e;
  }

  // ---------- listagem de produtos ----------
  function renderizarProdutos() {
    const termo = $("#busca-produto").value.trim().toLowerCase();
    const lista = estado.produtos.filter((p) =>
      !termo || p.nome.toLowerCase().includes(termo) || p.categoria.nome.toLowerCase().includes(termo));

    const tbody = $("#tbody-produtos");
    tbody.replaceChildren(...lista.map(linhaProduto));

    if (estado.produtos.length === 0) {
      mostrarVazio("produtos", "Nenhum produto cadastrado ainda. Use “Novo produto” para começar.");
    } else if (lista.length === 0) {
      mostrarVazio("produtos", "Nenhum produto encontrado para “" + $("#busca-produto").value.trim() + "”.");
    } else {
      mostrarVazio("produtos", "");
    }
  }

  function linhaProduto(p) {
    const estoque = el("td", { class: "num" }, String(p.quantidadeEstoque));
    if (p.quantidadeEstoque === 0) {
      estoque.append(el("span", { class: "alerta alerta--zero", text: "Zerado" }));
    } else if (p.quantidadeEstoque <= LIMITE_ESTOQUE_BAIXO) {
      estoque.append(el("span", { class: "alerta", text: "Baixo" }));
    }

    return el("tr", {},
      el("td", { class: "num", text: p.id }),
      el("td", { class: "forte", text: p.nome }),
      el("td", {}, etiquetaCategoria(p.categoria)),
      el("td", { class: "num", text: moeda.format(p.preco) }),
      estoque,
      el("td", { text: formatarData(p.dataCriacao) }),
      el("td", { class: "acoes" },
        el("button", { class: "btn btn--pequeno", type: "button", "aria-label": "Editar " + p.nome,
          onclick: () => abrirFormProduto(p), text: "Editar" }),
        el("button", { class: "btn btn--pequeno btn--perigo-suave", type: "button", "aria-label": "Excluir " + p.nome,
          onclick: () => excluirProduto(p), text: "Excluir" })));
  }

  $("#busca-produto").addEventListener("input", renderizarProdutos);

  // ---------- formulários: erros ----------
  function limparErros(form, areaGeral) {
    form.querySelectorAll(".campo__erro").forEach((p) => (p.textContent = ""));
    form.querySelectorAll("[aria-invalid]").forEach((i) => i.removeAttribute("aria-invalid"));
    areaGeral.hidden = true;
    areaGeral.textContent = "";
  }

  function erroCampo(input, mensagem) {
    input.setAttribute("aria-invalid", "true");
    const p = document.getElementById("erro-" + input.id);
    if (p) p.textContent = mensagem;
  }

  // Aplica erros vindos do backend ({campo: mensagem}) nos campos do formulário
  function aplicarErrosServidor(e, form, areaGeral, mapaCampos) {
    const nomes = Object.keys(e.fields || {});
    let algum = false;
    nomes.forEach((campo) => {
      const input = form.querySelector("#" + mapaCampos[campo]);
      if (input) { erroCampo(input, e.fields[campo]); algum = true; }
    });
    if (!algum) {
      areaGeral.textContent = e.message;
      areaGeral.hidden = false;
    }
  }

  // ---------- cadastro/edição de produto ----------
  const dlgProduto = $("#dlg-produto");
  const formProduto = $("#form-produto");
  const erroGeralProduto = $("#erro-geral-produto");
  const camposProduto = { nome: "p-nome", preco: "p-preco", quantidadeEstoque: "p-estoque", categoriaId: "p-categoria" };

  function preencherSelectCategorias(selecionado) {
    const select = $("#p-categoria");
    select.replaceChildren(el("option", { value: "", text: "Selecione uma categoria" }));
    estado.categorias.forEach((c) => select.append(el("option", { value: c.id, text: c.nome })));
    select.value = selecionado ? String(selecionado) : "";
  }

  async function abrirFormProduto(produto) {
    estado.editandoProdutoId = produto ? produto.id : null;
    $("#dlg-produto-titulo").textContent = produto ? "Editar produto" : "Novo produto";
    limparErros(formProduto, erroGeralProduto);

    // O <select> é alimentado pela API (GET /api/categorias) a cada abertura do formulário
    try {
      estado.categorias = await api.listarCategorias();
      definirStatus(true);
    } catch (e) {
      definirStatus(false);
      toast(e.message, "erro");
      return;
    }
    if (estado.categorias.length === 0) {
      toast("Cadastre ao menos uma categoria antes de criar produtos.", "erro");
      selecionarAba("categorias");
      return;
    }

    preencherSelectCategorias(produto ? produto.categoria.id : null);
    $("#p-nome").value = produto ? produto.nome : "";
    $("#p-preco").value = produto ? produto.preco : "";
    $("#p-estoque").value = produto ? produto.quantidadeEstoque : "";
    dlgProduto.showModal();
    $("#p-nome").focus();
  }

  function validarProduto() {
    limparErros(formProduto, erroGeralProduto);
    let valido = true;
    const nome = $("#p-nome"), preco = $("#p-preco"), estoque = $("#p-estoque"), cat = $("#p-categoria");

    if (!nome.value.trim()) { erroCampo(nome, "O nome é obrigatório."); valido = false; }
    else if (nome.value.length > 100) { erroCampo(nome, "O nome deve ter no máximo 100 caracteres."); valido = false; }

    if (preco.value === "") { erroCampo(preco, "O preço é obrigatório."); valido = false; }
    else if (!(Number(preco.value) >= 0.01)) { erroCampo(preco, "O preço deve ser maior que zero."); valido = false; }

    if (estoque.value === "") { erroCampo(estoque, "A quantidade em estoque é obrigatória."); valido = false; }
    else if (!Number.isInteger(Number(estoque.value)) || Number(estoque.value) < 0) {
      erroCampo(estoque, "Informe um número inteiro maior ou igual a zero."); valido = false;
    }

    if (!cat.value) { erroCampo(cat, "Selecione uma categoria."); valido = false; }

    if (!valido) formProduto.querySelector("[aria-invalid]").focus();
    return valido;
  }

  formProduto.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    if (!validarProduto()) return;

    const payload = {
      nome: $("#p-nome").value.trim(),
      preco: Number($("#p-preco").value),
      quantidadeEstoque: Number($("#p-estoque").value),
      categoriaId: Number($("#p-categoria").value),
    };
    const botao = $("#btn-salvar-produto");
    const edicao = estado.editandoProdutoId !== null;
    ocupado(botao, true, "Salvando…");
    try {
      if (edicao) await api.atualizarProduto(estado.editandoProdutoId, payload);
      else await api.criarProduto(payload);
      dlgProduto.close();
      toast(edicao ? "Produto atualizado." : "Produto cadastrado.");
      await carregarTudo();
    } catch (e) {
      if (e.status === 400) aplicarErrosServidor(e, formProduto, erroGeralProduto, camposProduto);
      else if (e.status === 404 && edicao) {
        dlgProduto.close();
        toast(e.message, "erro");
        await carregarTudo();
      } else {
        erroGeralProduto.textContent = e.message;
        erroGeralProduto.hidden = false;
      }
    } finally {
      ocupado(botao, false);
    }
  });

  $("#btn-novo-produto").addEventListener("click", () => abrirFormProduto(null));

  // ---------- exclusão (diálogo de confirmação reutilizável) ----------
  const dlgConfirmar = $("#dlg-confirmar");

  function confirmarExclusao(titulo, texto) {
    $("#dlg-confirmar-titulo").textContent = titulo;
    $("#dlg-confirmar-texto").textContent = texto;
    return new Promise((resolve) => {
      dlgConfirmar.returnValue = "";
      dlgConfirmar.addEventListener("close", () => resolve(dlgConfirmar.returnValue === "ok"), { once: true });
      dlgConfirmar.showModal();
    });
  }

  async function excluirProduto(p) {
    if (!(await confirmarExclusao("Excluir produto", "Excluir “" + p.nome + "”? Essa ação não pode ser desfeita."))) return;
    try {
      await api.excluirProduto(p.id);
      toast("Produto excluído.");
    } catch (e) {
      toast(e.message, "erro");
    }
    await carregarTudo();
  }

  // ---------- categorias ----------
  function renderizarCategorias() {
    const contagem = {};
    estado.produtos.forEach((p) => (contagem[p.categoria.id] = (contagem[p.categoria.id] || 0) + 1));

    $("#tbody-categorias").replaceChildren(...estado.categorias.map((c) =>
      el("tr", {},
        el("td", { class: "num", text: c.id }),
        el("td", {}, etiquetaCategoria(c)),
        el("td", { class: "num", text: contagem[c.id] || 0 }),
        el("td", { class: "acoes" },
          el("button", { class: "btn btn--pequeno", type: "button", "aria-label": "Renomear " + c.nome,
            onclick: () => abrirFormCategoria(c), text: "Renomear" }),
          el("button", { class: "btn btn--pequeno btn--perigo-suave", type: "button", "aria-label": "Excluir " + c.nome,
            onclick: () => excluirCategoria(c), text: "Excluir" })))));

    mostrarVazio("categorias", estado.categorias.length === 0
      ? "Nenhuma categoria cadastrada. Use “Nova categoria” para começar." : "");
  }

  const dlgCategoria = $("#dlg-categoria");
  const formCategoria = $("#form-categoria");
  const erroGeralCategoria = $("#erro-geral-categoria");

  function abrirFormCategoria(cat) {
    estado.editandoCategoriaId = cat ? cat.id : null;
    $("#dlg-categoria-titulo").textContent = cat ? "Renomear categoria" : "Nova categoria";
    limparErros(formCategoria, erroGeralCategoria);
    $("#c-nome").value = cat ? cat.nome : "";
    dlgCategoria.showModal();
    $("#c-nome").focus();
  }

  formCategoria.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    limparErros(formCategoria, erroGeralCategoria);
    const nome = $("#c-nome");
    if (!nome.value.trim()) { erroCampo(nome, "O nome da categoria é obrigatório."); nome.focus(); return; }
    if (nome.value.length > 60) { erroCampo(nome, "O nome da categoria deve ter no máximo 60 caracteres."); nome.focus(); return; }

    const botao = $("#btn-salvar-categoria");
    const edicao = estado.editandoCategoriaId !== null;
    ocupado(botao, true, "Salvando…");
    try {
      const payload = { nome: nome.value.trim() };
      if (edicao) await api.atualizarCategoria(estado.editandoCategoriaId, payload);
      else await api.criarCategoria(payload);
      dlgCategoria.close();
      toast(edicao ? "Categoria atualizada." : "Categoria cadastrada.");
      await carregarTudo();
    } catch (e) {
      if (e.status === 400) aplicarErrosServidor(e, formCategoria, erroGeralCategoria, { nome: "c-nome" });
      else if (e.status === 409) erroCampo(nome, e.message);
      else { erroGeralCategoria.textContent = e.message; erroGeralCategoria.hidden = false; }
    } finally {
      ocupado(botao, false);
    }
  });

  $("#btn-nova-categoria").addEventListener("click", () => abrirFormCategoria(null));

  async function excluirCategoria(c) {
    if (!(await confirmarExclusao("Excluir categoria", "Excluir a categoria “" + c.nome + "”?"))) return;
    try {
      await api.excluirCategoria(c.id);
      toast("Categoria excluída.");
    } catch (e) {
      // 409: categoria com produtos vinculados — a API explica o motivo
      toast(e.message, "erro");
    }
    await carregarTudo();
  }

  // ---------- fechar diálogos ----------
  document.querySelectorAll("dialog [data-fechar]").forEach((b) =>
    b.addEventListener("click", () => b.closest("dialog").close()));

  carregarTudo();
})();
