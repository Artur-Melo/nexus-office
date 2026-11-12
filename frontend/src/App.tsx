import { AppShell } from './components/layout/AppShell'
import { useRoute } from './lib/router'
import { HQPage } from './pages/HQPage'
import { AgentsPage } from './pages/AgentsPage'
import { ExecutionsPage } from './pages/ExecutionsPage'
import { WorkflowsPage } from './pages/WorkflowsPage'
import { ModelsPage } from './pages/ModelsPage'
import { ProjectsPage } from './pages/ProjectsPage'
import { MemoryPage } from './pages/MemoryPage'
import { SettingsPage } from './pages/SettingsPage'
import { NotFoundPage } from './pages/NotFoundPage'

/**
 * Mapa de rotas — espelha `src/config/navigation.ts`.
 * Novos módulos exigem uma entrada na navegação e uma rota aqui.
 */
export function App() {
  const { path, navigate } = useRoute()

  function renderPage() {
    switch (path) {
      case '/':
        return <HQPage onNavigate={navigate} />
      case '/agents':
        return <AgentsPage />
      case '/executions':
        return <ExecutionsPage onNavigate={navigate} />
      case '/workflows':
        return <WorkflowsPage />
      case '/models':
        return <ModelsPage />
      case '/projects':
        return <ProjectsPage />
      case '/memory':
        return <MemoryPage />
      case '/settings':
        return <SettingsPage />
      default:
        return <NotFoundPage onNavigate={navigate} />
    }
  }

  return <AppShell path={path}>{renderPage()}</AppShell>
}
