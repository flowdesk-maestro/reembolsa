# Reembolsa — visão do produto e escopo do MVP

## 1. Objetivo

O Reembolsa será uma aplicação web instalável (PWA), com prioridade para uso em celulares, destinada ao registro de despesas de viagens e à geração de prestações de contas/reembolsos.

O fluxo principal deve ser simples: o usuário cadastra um cliente, abre uma viagem, fotografa os comprovantes durante a viagem, confere os dados extraídos e, ao encerrar, gera um relatório PDF e o envia ao e-mail do cliente.

## 2. Usuários e uso

- O usuário da plataforma é o profissional que realiza viagens e registra despesas.
- O usuário cadastra seus clientes, informando nome e e-mail.
- Cada usuário só pode acessar seus próprios clientes, viagens e despesas.
- O cliente que recebe o relatório não precisa, no MVP, ter conta na plataforma.

## 3. Fluxo principal

1. Criar conta e entrar no sistema.
2. Cadastrar cliente (nome e e-mail).
3. Abrir viagem, informando finalidade, cliente, cidade/estado e data.
4. Durante a viagem, fotografar ou selecionar comprovantes.
5. O sistema tenta extrair os dados do comprovante e sugerir uma categoria.
6. O usuário confere e corrige os dados antes de confirmar a despesa.
7. O painel da viagem mostra despesas e totais.
8. Ao finalizar, gerar PDF e enviar ao e-mail cadastrado do cliente.
9. Registrar no histórico a situação da geração e do envio.

## 4. Categorias iniciais

- Alimentação/refeições
- Hospedagem
- Combustível
- Pedágios
- Estacionamento
- Transporte
- Outros

## 5. Escopo obrigatório do MVP

- Cadastro, autenticação e saída.
- Cadastro, edição e consulta de clientes.
- Abertura, edição, consulta e encerramento de viagens.
- Captura/upload de imagens de comprovantes.
- Extração assistida de dados por OCR/IA, com possibilidade de digitação manual.
- Tela de conferência antes de confirmar.
- Aviso para baixa confiança e possível duplicidade.
- Cadastro e edição de despesas.
- Resumo por viagem, categoria e total.
- Geração de PDF.
- Envio do PDF por e-mail ao cliente.
- Histórico de viagens, despesas e status de envio.
- Exclusão automática dos arquivos originais dos comprovantes após 30 dias do envio de cada arquivo.

## 6. Fora do MVP

Não implementar sem autorização expressa:
- Adiantamentos.
- Cartões corporativos.
- Aprovação hierárquica ou fluxo de aprovação.
- Integração bancária.
- Integração contábil.
- Relatórios gerenciais avançados.
- Aplicativos nativos separados para Android e iOS.
- Assinatura eletrônica ou portal do cliente.

## 7. Princípios de produto

- Mobile-first: telas simples e utilizáveis em celular.
- Poucos passos para registrar uma despesa.
- Conferência humana antes de confirmar informação extraída.
- Digitação manual como alternativa quando OCR/IA falhar.
- Nenhuma dependência rígida de um fornecedor específico de IA ou OCR.
- Não prometer disponibilidade ou capacidade que não tenha sido testada.
- Não criar funcionalidades extras por iniciativa própria.
