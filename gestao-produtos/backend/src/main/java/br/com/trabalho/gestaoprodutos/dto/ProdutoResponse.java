package br.com.trabalho.gestaoprodutos.dto;

import br.com.trabalho.gestaoprodutos.model.Produto;

import java.time.LocalDateTime;

/** Produto com os dados da Categoria aninhados no mesmo JSON. */
public record ProdutoResponse(
        Long id,
        String nome,
        Double preco,
        Integer quantidadeEstoque,
        LocalDateTime dataCriacao,
        CategoriaResponse categoria
) {
    public static ProdutoResponse de(Produto p) {
        return new ProdutoResponse(
                p.getId(),
                p.getNome(),
                p.getPreco(),
                p.getQuantidadeEstoque(),
                p.getDataCriacao(),
                CategoriaResponse.de(p.getCategoria()));
    }
}
