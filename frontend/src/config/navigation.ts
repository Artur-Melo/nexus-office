import type { IconName } from '../components/icons'

export type ModuleKey =
  | 'hq'
  | 'agents'
  | 'executions'
  | 'workflows'
  | 'models'
  | 'projects'
  | 'memory'
  | 'settings'

export type ModuleGroup = 'operation' | 'resources' | 'system'

export interface ModuleMeta {
  key: ModuleKey
  path: string
  label: string
  /** Nome curto usado em breadcrumbs e cartões. */
  shortLabel: string
  description: string
  icon: IconName
  group: ModuleGroup
  /** Fase do roadmap em que o módulo ganha funcionalidade real. */
  phase: number
  status: 'available' | 'planned'
}

/**
 * Fonte única de verdade para navegação, títulos e cartões de módulo.
 * Adicionar um módulo significa adicionar uma entrada aqui e uma rota em App.tsx.
 */
export const MODULES: ModuleMeta[] = [
  {
    key: 'hq',
    path: '/',
    label: 'Nexus HQ',
    shortLabel: 'HQ',
    description: 'Painel de controle do diretor: indicadores reais, projetos ativos, execuções e atividade recente.',
    icon: 'hq',
    group: 'operation',
    phase: 3,
    status: 'available',
  },
  {
    key: 'agents',
    path: '/agents',
    label: 'Nexus Agents',
    shortLabel: 'Agents',
    description: 'Cadastro real de agentes com função, modelo preferencial e status.',
    icon: 'agents',
    group: 'operation',
    phase: 2,
    status: 'available',
  },
  {
    key: 'executions',
    path: '/executions',
    label: 'Nexus Executions',
    shortLabel: 'Executions',
    description: 'Execução síncrona de tarefas pelo 9Router, com resposta, uso e histórico.',
    icon: 'activity',
    group: 'operation',
    phase: 3,
    status: 'available',
  },
  {
    key: 'workflows',
    path: '/workflows',
    label: 'Nexus Workflows',
    shortLabel: 'Workflows',
    description: 'Editor visual de automações e fluxos entre agentes, com React Flow.',
    icon: 'workflows',
    group: 'operation',
    phase: 4,
    status: 'planned',
  },
  {
    key: 'models',
    path: '/models',
    label: 'Nexus Models',
    shortLabel: 'Models',
    description: 'Catálogo real do 9Router, com cache, busca, filtro e identificação de combos.',
    icon: 'models',
    group: 'resources',
    phase: 3,
    status: 'available',
  },
  {
    key: 'projects',
    path: '/projects',
    label: 'Nexus Projects',
    shortLabel: 'Projects',
    description: 'Projetos reais com nome, descrição, status e datas persistidos localmente.',
    icon: 'projects',
    group: 'resources',
    phase: 2,
    status: 'available',
  },
  {
    key: 'memory',
    path: '/memory',
    label: 'Nexus Memory',
    shortLabel: 'Memory',
    description: 'Memória compartilhada entre agentes, com escopo e revisão pelo diretor.',
    icon: 'memory',
    group: 'resources',
    phase: 5,
    status: 'planned',
  },
  {
    key: 'settings',
    path: '/settings',
    label: 'Settings',
    shortLabel: 'Settings',
    description: 'Configurações gerais, segurança, aparência e estado real da API.',
    icon: 'settings',
    group: 'system',
    phase: 2,
    status: 'available',
  },
]

export const NAV_GROUPS: { id: ModuleGroup; label: string; items: ModuleMeta[] }[] = [
  { id: 'operation', label: 'Operação', items: MODULES.filter((m) => m.group === 'operation') },
  { id: 'resources', label: 'Recursos', items: MODULES.filter((m) => m.group === 'resources') },
  { id: 'system', label: 'Sistema', items: MODULES.filter((m) => m.group === 'system') },
]

export function findModule(path: string): ModuleMeta | undefined {
  return MODULES.find((m) => m.path === path)
}
