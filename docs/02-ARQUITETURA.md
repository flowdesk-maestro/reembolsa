# Reembolsa — arquitetura técnica inicial

## 1. Diretriz

Arquitetura simples, modular e de baixo custo, priorizando planos gratuitos durante desenvolvimento e piloto. A disponibilidade, os limites e os preços dos fornecedores devem ser conferidos novamente antes da publicação.

## 2. Tecnologias previstas

| Camada | Tecnologia prevista | Responsabilidade |
|---|---|---|
| Frontend | React + Vite + TypeScript | Interface do usuário |
| Estilos | Tailwind CSS | Componentes e layout |
| Aplicação móvel | PWA | Instalação pelo navegador em celulares |
| Hospedagem frontend | Cloudflare Pages | Publicação da interface |
| API/backend | Cloudflare Workers | Regras de negócio e integração segura |
| Banco/autenticação | Neon (PostgreSQL + Neon Auth + Data API) | Dados, contas e autenticação |
| Arquivos | Cloudflare R2 | Armazenamento temporário de comprovantes |
| E-mail | Resend ou alternativa equivalente | Envio do PDF |
| PDF | Geração a partir de HTML no backend | Relatório da prestação de contas |

A stack é uma decisão inicial, não uma autorização para criar contas, contratar serviços ou publicar sem aprovação.

## 3. IA e OCR agnósticos

O sistema não deve depender diretamente de um único fornecedor.

Criar interfaces internas independentes do fornecedor, por exemplo:

- `OcrProvider`: recebe uma imagem e retorna texto extraído, confiança quando disponível e metadados técnicos.
- `AiProvider`: recebe o texto extraído (e, se necessário, uma imagem) e retorna dados estruturados da despesa.
- `ExpenseExtractionService`: coordena OCR, interpretação, validação e tratamento de falhas.

Os módulos de negócio devem chamar essas interfaces, nunca SDKs de fornecedores diretamente.

### Adaptadores

Cada fornecedor será implementado em um adaptador separado. O OpenRouter pode ser um dos adaptadores de IA, mas não deve ser o nome nem a dependência central do sistema. Outros provedores poderão ser adicionados ou substituídos por configuração.

A mesma cautela vale para OCR: começar com um fornecedor escolhido após testes, mantendo a interface substituível.

### Contrato de saída sugerido

A extração deve retornar campos estruturados, por exemplo:

- `merchant_name`
- `document_date`
- `total_amount`
- `currency`
- `description`
- `suggested_category`
- `confidence`
- `warnings`

A saída da IA é uma sugestão. O usuário precisa revisar e confirmar antes de criar/alterar a despesa.

Não confiar cegamente em JSON gerado pelo modelo: validar tipos, valores, datas e campos obrigatórios no backend.

## 4. Segurança

- Segredos e chaves de API somente no backend, nunca no frontend.
- Separação de dados por usuário.
- Row Level Security (RLS) no Neon, via `auth.user_id()` (JWT da Neon Auth
  repassado à Data API).
- Arquivos privados no R2, com acesso temporário controlado.
- Validar tipo, tamanho e conteúdo dos uploads.
- Não registrar tokens, credenciais ou imagens completas em logs.
- Minimizar dados enviados aos provedores de OCR/IA.
- Tratar comprovantes como conteúdo potencialmente sensível.
- Definir política de privacidade, termos, retenção e contratos com fornecedores antes da produção.

## 5. Retenção de comprovantes

- Cada arquivo original deve receber `uploaded_at` e `expires_at`.
- `expires_at` será calculado como 30 dias após o envio daquele arquivo.
- Uma rotina agendada no backend identifica arquivos vencidos e tenta excluí-los do R2.
- Registrar o resultado da exclusão sem guardar o conteúdo do comprovante.
- O histórico estruturado da despesa pode permanecer, conforme política de retenção a ser definida.
- A geração do PDF não deve ser tratada como prova de que o arquivo original foi excluído.
- Antes de produção, verificar também retenção em logs, filas, cache, backups e nos fornecedores externos.

A regra de 30 dias é uma regra de produto acordada para os arquivos originais enviados. A redação jurídica e os detalhes de retenção em terceiros serão definidos posteriormente, antes da abertura ao público.

## 6. Falhas e disponibilidade

- Se OCR ou IA falhar, permitir cadastro manual.
- Se um modelo gratuito estiver indisponível ou atingir limite, não perder a imagem nem os dados já informados.
- Não prometer que modelos gratuitos terão disponibilidade contínua.
- Registrar erros técnicos de forma segura e permitir nova tentativa.
