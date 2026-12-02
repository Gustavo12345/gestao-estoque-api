package br.com.trabalho.gestaoprodutos.exception;

/** Resulta em 400 Bad Request apontando o campo cuja referência é inválida. */
public class ReferenciaInvalidaException extends RuntimeException {
    private final String campo;

    public ReferenciaInvalidaException(String campo, String mensagem) {
        super(mensagem);
        this.campo = campo;
    }

    public String getCampo() {
        return campo;
    }
}
