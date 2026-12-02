package br.com.trabalho.gestaoprodutos.config;

import br.com.trabalho.gestaoprodutos.model.Categoria;
import br.com.trabalho.gestaoprodutos.model.Produto;
import br.com.trabalho.gestaoprodutos.repository.CategoriaRepository;
import br.com.trabalho.gestaoprodutos.repository.ProdutoRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Popula o banco H2 (em memória) com dados iniciais para demonstração. */
@Configuration
public class DataLoader {

    @Bean
    CommandLineRunner popularBanco(CategoriaRepository categorias, ProdutoRepository produtos) {
        return args -> {
            if (categorias.count() > 0) {
                return;
            }
            Categoria perifericos = categorias.save(new Categoria("Periféricos"));
            Categoria monitores = categorias.save(new Categoria("Monitores"));
            Categoria armazenamento = categorias.save(new Categoria("Armazenamento"));
            categorias.save(new Categoria("Cabos e adaptadores"));

            produtos.save(novo("Teclado Mecânico", 199.90, 15, perifericos));
            produtos.save(novo("Mouse Gamer", 89.90, 20, perifericos));
            produtos.save(novo("Monitor 24\" Full HD", 749.00, 4, monitores));
            produtos.save(novo("SSD NVMe 1 TB", 389.50, 12, armazenamento));
        };
    }

    private Produto novo(String nome, double preco, int estoque, Categoria categoria) {
        Produto p = new Produto();
        p.setNome(nome);
        p.setPreco(preco);
        p.setQuantidadeEstoque(estoque);
        p.setCategoria(categoria);
        return p;
    }
}
