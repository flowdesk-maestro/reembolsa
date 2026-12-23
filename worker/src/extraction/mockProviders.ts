import type { AiProvider, OcrProvider, OcrResult, ReceiptImage } from './types'

/**
 * Adaptador de OCR usado quando nenhum provedor real está configurado
 * (OCR_PROVIDER vazio). Não chama nenhum serviço externo nem lê o conteúdo
 * da imagem — apenas devolve um texto simulado para permitir testar o fluxo
 * de extração de ponta a ponta sem custo e sem uma conta externa.
 */
export class MockOcrProvider implements OcrProvider {
  readonly name = 'mock'

  async extractText(_image: ReceiptImage): Promise<OcrResult> {
    return {
      text: '[simulado] Nenhum provedor de OCR real configurado (OCR_PROVIDER).',
      confidence: null,
    }
  }
}

/**
 * Adaptador de IA usado quando o usuário ainda não cadastrou sua própria
 * chave de IA em Configurações (cada usuário traz a sua — ver src/settings/).
 * Devolve sempre uma sugestão vazia com um aviso, deixando claro que o
 * preenchimento deve ser manual — nunca inventa dados de despesa.
 */
export class MockAiProvider implements AiProvider {
  readonly name = 'mock'

  async extractExpenseData(_input: { text: string; image: ReceiptImage }): Promise<unknown> {
    return {
      merchant_name: null,
      document_date: null,
      total_amount: null,
      currency: 'BRL',
      description: null,
      suggested_category: null,
      confidence: 0,
      warnings: [
        'Nenhuma chave de IA configurada. Cadastre uma em Configurações para habilitar a leitura automática, ou preencha os campos manualmente.',
      ],
    }
  }
}
