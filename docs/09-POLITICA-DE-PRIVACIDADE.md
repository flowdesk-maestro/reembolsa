# Reembolsa — Política de Privacidade (minuta para o piloto)

> **Aviso importante:** esta é uma **minuta**, escrita para apoiar o piloto
> controlado da Fase 10, não um documento jurídico definitivo. Não foi
> escrita nem revisada por um advogado. **Recomenda-se revisão jurídica,
> inclusive à luz da Lei Geral de Proteção de Dados (Lei nº 13.709/2018),
> antes de qualquer disponibilização pública** fora do piloto fechado e
> convidado.

Última atualização: 2026-12-21.

## 1. Quem trata seus dados

[Preencher: nome/razão social e um e-mail de contato do responsável pelo
tratamento dos dados ("controlador", no sentido da LGPD) — pendente de
definição conforme `docs/06-DECISOES-E-PENDENCIAS.md`.]

## 2. Quais dados o Reembolsa coleta

- **Dados de conta:** e-mail, nome completo e senha (a senha fica apenas com
  o provedor de autenticação, Neon; o Reembolsa não armazena a senha em
  texto).
- **Dados de perfil:** nome completo do profissional.
- **Dados de clientes que você cadastra:** nome e e-mail do cliente.
- **Dados de viagens:** finalidade, cliente associado, cidade, estado, datas
  de início/encerramento.
- **Dados de despesas:** estabelecimento, data, valor, moeda, descrição,
  categoria e observações que você registrar.
- **Comprovantes:** as imagens que você anexar a uma despesa.
- **Dados técnicos mínimos** gerados pelo uso do serviço (ex.: registros
  técnicos de erro do servidor, sem token de acesso, senha ou o conteúdo do
  comprovante).

O Reembolsa não coleta dados de pagamento (o produto é gratuito nesta fase)
e não usa cookies de rastreamento publicitário.

## 3. Para que usamos seus dados

- Fazer funcionar o cadastro, login, clientes, viagens, despesas e
  comprovantes.
- Gerar o PDF de prestação de contas e, quando você solicitar, enviá-lo por
  e-mail ao cliente indicado por você.
- Quando configurado (ver seção 5), sugerir dados de uma despesa a partir da
  leitura automática (OCR/IA) de um comprovante — sempre sujeita à sua
  revisão antes de confirmar.
- Manter a segurança e o funcionamento do serviço (ex.: excluir
  automaticamente comprovantes vencidos).

Não usamos seus dados para publicidade, não os vendemos e não os
compartilhamos com terceiros além do descrito na seção 5.

## 4. Por quanto tempo guardamos

- **Imagem original do comprovante:** até 30 dias após o envio individual de
  cada arquivo, quando é excluída automaticamente do armazenamento.
- **Histórico estruturado da despesa** (valores, datas, categoria,
  descrição): permanece após a exclusão da imagem, pois é a prestação de
  contas que você mantém no app; é excluído quando você excluir o registro
  ou encerrar sua conta.
- **Dados de conta, clientes e viagens:** enquanto sua conta existir, ou até
  você pedir a exclusão.
- Não presumimos que excluir um arquivo do armazenamento principal apaga
  cópias eventualmente existentes em backups técnicos ou nos registros dos
  provedores usados (seção 5); nenhuma política detalhada de backup foi
  definida até esta fase (pendência registrada em
  `docs/06-DECISOES-E-PENDENCIAS.md`).

## 5. Com quem seus dados podem ser compartilhados

O Reembolsa usa os seguintes prestadores de serviço ("operadores", no
sentido da LGPD) para funcionar:

- **Neon** — banco de dados e autenticação. Guarda seus dados de conta,
  clientes, viagens e despesas, protegidos por controle de acesso que só
  permite a você ver os próprios registros.
- **Cloudflare** — hospedagem do aplicativo, do backend (Worker) e
  armazenamento dos arquivos de comprovante (R2).
- **Provedor de e-mail** — usado apenas quando você solicita o envio do
  relatório a um cliente. Nesta fase do piloto, por padrão nenhum provedor
  real está configurado (adaptador "mock": a tentativa de envio é registrada
  como falha e nenhum e-mail real é enviado); se um provedor real for
  contratado, esta política será atualizada antes de ativá-lo.
- **Provedor de OCR/IA** — usado apenas se você solicitar a sugestão
  automática de dados de um comprovante. Nesta fase do piloto, por padrão
  nenhum provedor real está configurado (adaptador "mock": nenhuma imagem
  ou dado é enviado a um serviço externo de OCR/IA); se um provedor real for
  contratado, esta política será atualizada e o envio será limitado ao
  mínimo necessário para a extração.

Esses prestadores podem processar dados em servidores fora do Brasil,
conforme a infraestrutura de cada um. Não fazemos outro compartilhamento de
dados com terceiros.

## 6. Seus direitos

Você pode, a qualquer momento, pelo contato indicado na seção 1:
- Pedir acesso aos dados que temos sobre você.
- Pedir a correção de dados incorretos.
- Pedir a exclusão da sua conta e dos seus dados.
- Retirar consentimentos eventualmente dados.
- Pedir a portabilidade dos seus dados, quando aplicável.

## 7. Segurança

- Cada usuário só acessa os próprios registros (controle de acesso aplicado
  no banco de dados, não apenas na tela).
- Comprovantes são tratados como dados sensíveis: ficam em área privada, não
  são expostos publicamente, e erros técnicos são registrados sem incluir o
  conteúdo do comprovante, tokens ou credenciais.
- Nenhuma senha, chave de API ou segredo de provedor é guardado no código do
  aplicativo.
- Apesar dessas medidas, nenhum sistema é absolutamente seguro; em caso de
  incidente relevante, você será informado pelo contato que cadastrar.

## 8. Menores de idade

O Reembolsa não é destinado a menores de 18 anos.

## 9. Alterações desta política

Esta política pode mudar durante o piloto. Mudanças relevantes serão
comunicadas aos participantes.

## 10. Contato

[Mesmo contato da seção 1 — pendente de definição conforme
`docs/06-DECISOES-E-PENDENCIAS.md`.]
