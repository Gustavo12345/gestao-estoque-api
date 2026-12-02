package br.com.trabalho.gestaoprodutos.dto;

import br.com.trabalho.gestaoprodutos.model.Categoria;

public record CategoriaResponse(Long id, String nome) {
    public static CategoriaResponse de(Categoria categoria) {
        return new CategoriaResponse(categoria.getId(), categoria.getNome());
    }
}
