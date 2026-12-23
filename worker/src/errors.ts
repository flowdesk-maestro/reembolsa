/** Lançado quando um adaptador (OCR, IA, e-mail) é selecionado por
 * configuração mas ainda não tem implementação real — nunca por um nome de
 * fornecedor fixo na lógica de negócio. */
export class ProviderNotConfiguredError extends Error {}
