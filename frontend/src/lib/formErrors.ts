import { ApiError } from './api'

/**
 * Converte os detalhes de validação da API em erros por campo.
 * O backend continua sendo a autoridade: isto apenas posiciona a mensagem
 * no campo correspondente do formulário.
 */
export function mapFieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError)) return {}

  const result: Record<string, string> = {}
  for (const detail of error.details) {
    if (detail.field && !result[detail.field]) {
      result[detail.field] = detail.message
    }
  }
  return result
}
