import { Component } from 'react'
import WorksheetSidebar from './components/WorksheetSidebar'
import Toolbar, { BreadcrumbBar } from './components/Toolbar'
import FlowCanvas from './components/FlowCanvas'
import NodePanel from './components/NodePanel'
import { useStore } from './store'

class ErrorBoundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(e) { return { error: e } }
  render() {
    if (this.state.error) {
      return (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12, color: '#8da0bc', background: '#0e1117' }}>
          <div style={{ fontSize: 32 }}>⚠️</div>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#e2e8f0' }}>Something went wrong</div>
          <div style={{ fontSize: 11, maxWidth: 300, textAlign: 'center', opacity: .7 }}>{String(this.state.error.message)}</div>
          <button onClick={() => this.setState({ error: null })} style={{ marginTop: 8, padding: '8px 20px', borderRadius: 9, background: 'rgba(0,212,255,.1)', border: '1px solid rgba(0,212,255,.3)', color: '#00d4ff', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
            Retry
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

export default function App() {
  const selectedNodeId = useStore(s => s.selectedNodeId)
  const setSelectedNode = useStore(s => s.setSelectedNode)

  return (
    <div style={{ display: 'flex', height: '100vh', flexDirection: 'column', background: 'var(--bg)' }}>
      <Toolbar />
      <BreadcrumbBar />
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <WorksheetSidebar />
        <ErrorBoundary>
          <FlowCanvas
            onNodeClick={(node) => setSelectedNode(node.id)}
            onPaneClick={() => setSelectedNode(null)}
          />
        </ErrorBoundary>
        {selectedNodeId && (
          <NodePanel
            nodeId={selectedNodeId}
            onClose={() => setSelectedNode(null)}
          />
        )}
      </div>
    </div>
  )
}
