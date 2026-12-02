package br.com.trabalho.gestaoprodutos.service;

import br.com.trabalho.gestaoprodutos.dto.CategoriaRequest;
import br.com.trabalho.gestaoprodutos.dto.CategoriaResponse;
import br.com.trabalho.gestaoprodutos.exception.ConflitoException;
import br.com.trabalho.gestaoprodutos.exception.RecursoNaoEncontradoException;
import br.com.trabalho.gestaoprodutos.model.Categoria;
import br.com.trabalho.gestaoprodutos.repository.CategoriaRepository;
import br.com.trabalho.gestaoprodutos.repository.ProdutoRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CategoriaService {
    private final CategoriaRepository categoriaRepository;
    private final ProdutoRepository produtoRepository;

    public CategoriaService(CategoriaRepository categoriaRepository, ProdutoRepository produtoRepository) {
        this.categoriaRepository = categoriaRepository;
        this.produtoRepository = produtoRepository;
    }

    @Transactional(readOnly = true)
    public List<CategoriaResponse> listar() {
        return categoriaRepository.findAll(Sort.by("nome").ascending())
                .stream().map(CategoriaResponse::de).toList();
    }

    @Transactional(readOnly = true)
    public CategoriaResponse buscar(Long id) {
        return CategoriaResponse.de(obter(id));
    }

    @Transactional
    public CategoriaResponse criar(CategoriaRequest req) {
        String nome = req.nome().trim();
        garantirNomeDisponivel(nome, null);
        return CategoriaResponse.de(categoriaRepository.save(new Categoria(nome)));
    }

    @Transactional
    public CategoriaResponse atualizar(Long id, CategoriaRequest req) {
        Categoria categoria = obter(id);
        String nome = req.nome().trim();
        garantirNomeDisponivel(nome, id);
        categoria.setNome(nome);
        return CategoriaResponse.de(categoriaRepository.save(categoria));
    }

    @Transactional
    public void excluir(Long id) {
        Categoria categoria = obter(id);
        long vinculados = produtoRepository.countByCategoriaId(id);
        if (vinculados > 0) {
            throw new ConflitoException("Não é possível excluir a categoria \"" + categoria.getNome()
                    + "\": há " + vinculados + " produto(s) vinculado(s) a ela.");
        }
        categoriaRepository.delete(categoria);
    }

    private Categoria obter(Long id) {
        return categoriaRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Categoria " + id + " não encontrada."));
    }

    private void garantirNomeDisponivel(String nome, Long idAtual) {
        categoriaRepository.findByNomeIgnoreCase(nome).ifPresent(existente -> {
            if (!existente.getId().equals(idAtual)) {
                throw new ConflitoException("Já existe uma categoria chamada \"" + existente.getNome() + "\".");
            }
        });
    }
}
