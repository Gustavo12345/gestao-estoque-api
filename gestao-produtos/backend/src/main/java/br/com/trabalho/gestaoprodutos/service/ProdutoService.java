package br.com.trabalho.gestaoprodutos.service;

import br.com.trabalho.gestaoprodutos.dto.ProdutoRequest;
import br.com.trabalho.gestaoprodutos.dto.ProdutoResponse;
import br.com.trabalho.gestaoprodutos.exception.RecursoNaoEncontradoException;
import br.com.trabalho.gestaoprodutos.exception.ReferenciaInvalidaException;
import br.com.trabalho.gestaoprodutos.model.Categoria;
import br.com.trabalho.gestaoprodutos.model.Produto;
import br.com.trabalho.gestaoprodutos.repository.CategoriaRepository;
import br.com.trabalho.gestaoprodutos.repository.ProdutoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ProdutoService {
    private final ProdutoRepository produtoRepository;
    private final CategoriaRepository categoriaRepository;

    public ProdutoService(ProdutoRepository produtoRepository, CategoriaRepository categoriaRepository) {
        this.produtoRepository = produtoRepository;
        this.categoriaRepository = categoriaRepository;
    }

    @Transactional(readOnly = true)
    public List<ProdutoResponse> listar() {
        return produtoRepository.listarComCategoria().stream().map(ProdutoResponse::de).toList();
    }

    @Transactional(readOnly = true)
    public ProdutoResponse buscar(Long id) {
        return ProdutoResponse.de(obter(id));
    }

    @Transactional
    public ProdutoResponse criar(ProdutoRequest req) {
        Produto produto = new Produto();
        preencher(produto, req);
        return ProdutoResponse.de(produtoRepository.save(produto));
    }

    @Transactional
    public ProdutoResponse atualizar(Long id, ProdutoRequest req) {
        Produto produto = obter(id);
        preencher(produto, req);
        return ProdutoResponse.de(produtoRepository.save(produto));
    }

    @Transactional
    public void excluir(Long id) {
        if (!produtoRepository.existsById(id)) {
            throw new RecursoNaoEncontradoException("Produto " + id + " não encontrado.");
        }
        produtoRepository.deleteById(id);
    }

    private Produto obter(Long id) {
        return produtoRepository.buscarComCategoria(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Produto " + id + " não encontrado."));
    }

    private void preencher(Produto produto, ProdutoRequest req) {
        Categoria categoria = categoriaRepository.findById(req.categoriaId())
                .orElseThrow(() -> new ReferenciaInvalidaException("categoriaId",
                        "A categoria informada não existe."));
        produto.setNome(req.nome().trim());
        produto.setPreco(req.preco());
        produto.setQuantidadeEstoque(req.quantidadeEstoque());
        produto.setCategoria(categoria);
    }
}
