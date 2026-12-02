package br.com.trabalho.gestaoprodutos.exception;

/** Resulta em 409 Conflict (ex.: nome duplicado ou categoria com produtos). */
public class ConflitoException extends RuntimeException {
    public ConflitoException(String mensagem) {
        super(mensagem);
    }
}
