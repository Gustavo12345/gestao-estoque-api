package br.com.trabalho.gestaoprodutos.exception;

/** Resulta em 404 Not Found. */
public class RecursoNaoEncontradoException extends RuntimeException {
    public RecursoNaoEncontradoException(String mensagem) {
        super(mensagem);
    }
}
