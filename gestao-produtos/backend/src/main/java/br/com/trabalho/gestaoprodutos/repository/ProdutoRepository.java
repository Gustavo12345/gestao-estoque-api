package br.com.trabalho.gestaoprodutos.repository;

import br.com.trabalho.gestaoprodutos.model.Produto;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProdutoRepository extends JpaRepository<Produto, Long> {

    /** JOIN FETCH: traz produtos e categorias em uma única consulta SQL. */
    @Query("select p from Produto p join fetch p.categoria order by p.id")
    List<Produto> listarComCategoria();

    @Query("select p from Produto p join fetch p.categoria where p.id = :id")
    Optional<Produto> buscarComCategoria(Long id);

    long countByCategoriaId(Long categoriaId);
}
