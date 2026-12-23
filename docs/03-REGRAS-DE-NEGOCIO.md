# Reembolsa — regras de negócio

## Clientes

- Pertencem ao usuário que os cadastrou.
- Campos iniciais: nome e e-mail.
- Não permitir que um usuário consulte ou altere clientes de outro usuário.

## Viagens

- Pertencem a um usuário e estão associadas a um cliente cadastrado por ele.
- Campos iniciais: finalidade, cliente, cidade, estado, data de início e, quando aplicável, data de encerramento.
- Estados iniciais sugeridos: `open` e `closed`.
- Uma viagem encerrada não deve aceitar novas despesas sem reabertura explícita.

## Despesas

- Pertencem a uma viagem.
- Campos: estabelecimento, data, valor, moeda (BRL inicialmente), descrição, categoria e observações opcionais.
- Categorias iniciais: alimentação/refeições, hospedagem, combustível, pedágios, estacionamento, transporte e outros.
- A despesa só é confirmada depois da revisão do usuário.
- Deve existir inclusão e edição manual.
- Alertar para possível duplicidade, sem bloquear automaticamente.

## Comprovantes

- Podem ser fotografados pela câmera ou selecionados da galeria/arquivos.
- Armazenar o original em área privada.
- A data limite de retenção é 30 dias contados individualmente a partir do envio do arquivo.
- Informar ao usuário que os arquivos originais são temporários e exibir, quando possível, a data prevista de exclusão.
- O sistema deve permitir continuar o registro manualmente se a leitura automática não funcionar.

## Extração OCR/IA

- A extração não confirma nem grava uma despesa sem revisão humana.
- Mostrar campos reconhecidos e permitir correção.
- Sinalizar baixa confiança e campos ausentes.
- O backend valida a resposta antes de apresentá-la.
- A aplicação usa interfaces agnósticas para OCR e IA.

## Encerramento e relatório

- Ao encerrar a viagem, consolidar despesas e totais.
- Gerar PDF com identificação do profissional, cliente, viagem, despesas e totais.
- Enviar para o e-mail do cliente, mediante ação explícita do usuário.
- Registrar data/hora e resultado do envio.
- Não declarar envio concluído se o serviço de e-mail retornar erro.
- O usuário deve poder baixar o PDF.

## Conta e privacidade

- Cada usuário acessa somente os próprios registros.
- Não compartilhar dados entre contas.
- O produto começa gratuito; não implementar cobrança ou planos pagos no MVP.
- Termos de Uso e Política de Privacidade serão elaborados em etapa posterior, antes da disponibilização pública.
