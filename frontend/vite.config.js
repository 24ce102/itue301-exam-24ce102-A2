import { defineConfig } from 'vite';

// The comparison build changes only how AgentPanel is imported.
export default defineConfig(({ mode }) => ({
  plugins: mode === 'eager' ? [{
    name: 'eager-agent-comparison',
    enforce: 'pre',
    transform(source, id) {
      if (!id.replaceAll('\\', '/').endsWith('/src/main.jsx')) return;
      return source.replace(
        "const AgentPanel = lazy(() => import('./pages/AgentPanel.jsx'));",
        "import AgentPanel from './pages/AgentPanel.jsx';"
      );
    }
  }] : []
}));
