package br.com.meunegocio360.core.venda.domain;

import br.com.meunegocio360.core.shared.error.ErroDeNegocio;

public final class ErroVenda {
  private ErroVenda() {}

  public static ErroDeNegocio naoEncontrada() {
    return erro(
        404, "SALE_NOT_FOUND", "Venda não encontrada", "A venda não existe na empresa ativa.");
  }

  public static ErroDeNegocio statusInvalido() {
    return erro(
        422,
        "SALE_INVALID_STATUS",
        "Operação incompatível",
        "A venda não permite esta operação no status atual.");
  }

  public static ErroDeNegocio semItens() {
    return erro(
        422, "SALE_WITHOUT_ITEMS", "Venda sem itens", "A confirmação exige ao menos um item.");
  }

  public static ErroDeNegocio totalZero() {
    return erro(
        422,
        "SALE_TOTAL_ZERO",
        "Venda com total zero",
        "A confirmação exige um total maior que zero.");
  }

  public static ErroDeNegocio limiteTotal() {
    return erro(
        422,
        "SALE_TOTAL_LIMIT_EXCEEDED",
        "Limite de valor excedido",
        "O total do item ou da venda excede o limite permitido.");
  }

  public static ErroDeNegocio clienteInvalido() {
    return erro(
        422,
        "CUSTOMER_INVALID",
        "Cliente inválido",
        "O cliente não existe ou está inativo na empresa ativa.");
  }

  public static ErroDeNegocio itemInvalido(int indice) {
    ErroDeNegocio erro =
        erro(
            422,
            "ITEM_INVALID",
            "Item inválido",
            "O item não existe ou está inativo na empresa ativa.");
    erro.setField("itens[" + indice + "].itemCatalogoId");
    erro.setFieldMessage("deve existir e estar ativo na empresa ativa");
    return erro;
  }

  public static ErroDeNegocio versaoDesatualizada() {
    return erro(
        409,
        "VERSION_CONFLICT",
        "Conflito de versão",
        "A venda foi alterada por outra operação. Consulte os dados atuais e tente novamente.");
  }

  public static ErroDeNegocio contaPaga() {
    return erro(
        422,
        "SALE_HAS_PAID_RECEIVABLES",
        "Venda com conta paga",
        "Não é possível cancelar a venda enquanto houver conta a receber paga.");
  }

  public static ErroDeNegocio parametroInvalido(String campo, String mensagem) {
    ErroDeNegocio erro =
        erro(400, "VALIDATION_ERROR", "Dados inválidos", "Um ou mais campos são inválidos.");
    erro.setField(campo);
    erro.setFieldMessage(mensagem);
    return erro;
  }

  private static ErroDeNegocio erro(int status, String code, String title, String detail) {
    return new ErroDeNegocio(status, code, title, detail);
  }
}
