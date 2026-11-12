import type { IconName } from '../components/icons'

/**
 * Referência das integrações previstas.
 *
 * Nenhum status aqui é verificado em tempo de execução nesta fase. Os rótulos
 * descrevem apenas o que está configurado no projeto — nunca uma conexão que
 * não existe. A verificação real de provedores entra em uma fase futura.
 */
export interface ProviderReference {
  id: string
  name: string
  kind: string
  stateLabel: string
  detail: string
  icon: IconName
}

export const PROVIDER_REFERENCES: ProviderReference[] = [
  {
    id: '9router',
    name: '9Router',
    kind: 'Modelos na nuvem',
    stateLabel: 'Não configurado',
    detail: 'Endpoint local previsto em 127.0.0.1:20128. Nenhuma chave cadastrada.',
    icon: 'cloud',
  },
  {
    id: 'ollama',
    name: 'Ollama',
    kind: 'Modelos locais',
    stateLabel: 'Não configurado',
    detail: 'Integração prevista. Instalação e disponibilidade não verificadas.',
    icon: 'server',
  },
  {
    id: 'n8n',
    name: 'n8n',
    kind: 'Automação externa',
    stateLabel: 'Planejado',
    detail: 'Integração prevista para uma fase futura. Nada conectado.',
    icon: 'network',
  },
  {
    id: 'langgraph',
    name: 'LangGraph',
    kind: 'Orquestração',
    stateLabel: 'Planejado',
    detail: 'Camada interna de execução ainda não implementada.',
    icon: 'layers',
  },
]
