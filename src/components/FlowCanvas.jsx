import { useCallback, useEffect, useRef, useState } from 'react'
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  addEdge,
  useNodesState,
  useEdgesState,
  MarkerType,
  BackgroundVariant,
  Panel,
} from 'reactflow'
import 'reactflow/dist/style.css'
import { useStore } from '../store'
import CustomNode from './nodes/CustomNode'
import { TYPE_MAP } from './nodes/CustomNode'

const nodeTypes = { ainode: CustomNode }

const edgeDefaults = {
  animated: true,
  style: { stroke: 'rgba(0,212,255,.55)', strokeWidth: 2 },
  markerEnd: { type: MarkerType.ArrowClosed, color: '#00d4ff', width: 18, height: 18 },
}

export default function FlowCanvas({ onNodeClick, onPaneClick }) {
  const activeId = useStore(s => s.activeId)
  const pendingNode = useStore(s => s.pendingNode)
  const consumePendingNode = useStore(s => s.consumePendingNode)
  const clearSignal = useStore(s => s.clearSignal)
  const deleteSignal = useStore(s => s.deleteSignal)
  const consumeDeleteSignal = useStore(s => s.consumeDeleteSignal)
  const pendingNodeUpdate = useStore(s => s.pendingNodeUpdate)
  const consumeNodeUpdate = useStore(s => s.consumeNodeUpdate)
  const saveCurrentCanvas = useStore(s => s.saveCurrentCanvas)
  const loadCanvasData = useStore(s => s.loadCanvasData)

  const [nodes, setNodes, onNodesChange] = useNodesState([])
  const [edges, setEdges, onEdgesChange] = useEdgesState([])
  const [loaded, setLoaded] = useState(false)

  // Async load from IndexedDB on mount / worksheet switch
  useEffect(() => {
    setLoaded(false)
    loadCanvasData(activeId).then(data => {
      setNodes(data.nodes || [])
      setEdges(data.edges || [])
      setLoaded(true)
    }).catch(() => {
      setNodes([])
      setEdges([])
      setLoaded(true)
    })
  }, [activeId])

  // Refs for cleanup/flush
  const nodesRef = useRef(nodes)
  const edgesRef = useRef(edges)
  const saveTimerRef = useRef(null)
  const loadedRef = useRef(false)

  useEffect(() => { nodesRef.current = nodes }, [nodes])
  useEffect(() => { edgesRef.current = edges }, [edges])
  useEffect(() => { loadedRef.current = loaded }, [loaded])

  // Debounce-save — ONLY after data has finished loading
  useEffect(() => {
    if (!loaded) return   // ← prevents saving the empty reset state
    clearTimeout(saveTimerRef.current)
    saveTimerRef.current = setTimeout(() => {
      saveCurrentCanvas(nodes, edges)
    }, 600)
  }, [nodes, edges, loaded])

  // Flush save on unmount so switching worksheets never loses data
  useEffect(() => {
    return () => {
      if (!loadedRef.current) return
      clearTimeout(saveTimerRef.current)
      saveCurrentCanvas(nodesRef.current, edgesRef.current)
    }
  }, [])

  // Consume pending node from toolbar
  useEffect(() => {
    if (pendingNode) {
      setNodes(ns => [...ns, pendingNode])
      consumePendingNode()
    }
  }, [pendingNode])

  // Consume clear signal — only after loaded
  const prevClearSignal = useRef(clearSignal)
  useEffect(() => {
    if (!loaded) return
    if (clearSignal !== prevClearSignal.current) {
      prevClearSignal.current = clearSignal
      setNodes([])
      setEdges([])
    }
  }, [clearSignal])

  // Consume delete signal (from NodePanel)
  useEffect(() => {
    if (deleteSignal) {
      setNodes(ns => ns.filter(n => n.id !== deleteSignal))
      setEdges(es => es.filter(e => e.source !== deleteSignal && e.target !== deleteSignal))
      consumeDeleteSignal()
    }
  }, [deleteSignal])

  // Consume node data update (from NodePanel editing)
  useEffect(() => {
    if (pendingNodeUpdate) {
      const { nodeId, patch } = pendingNodeUpdate
      setNodes(ns => ns.map(n => n.id === nodeId ? { ...n, data: { ...n.data, ...patch } } : n))
      consumeNodeUpdate()
    }
  }, [pendingNodeUpdate])

  const onConnect = useCallback((params) => {
    setEdges(es => addEdge({ ...params, ...edgeDefaults }, es))
  }, [setEdges])

  // MiniMap node color
  const miniMapColor = useCallback((node) => {
    return TYPE_MAP[node.data?.nodeType]?.border || '#00d4ff'
  }, [])

  return (
    <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
      <ReactFlow
        key={activeId}
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={(_, node) => onNodeClick(node)}
        onPaneClick={onPaneClick}
        nodeTypes={nodeTypes}
        defaultEdgeOptions={edgeDefaults}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        proOptions={{ hideAttribution: true }}
        deleteKeyCode={['Backspace', 'Delete']}
        multiSelectionKeyCode="Shift"
        selectNodesOnDrag={false}
        style={{ background: '#0e1117' }}
        connectionLineStyle={{ stroke: 'rgba(0,212,255,.6)', strokeWidth: 2, strokeDasharray: '5 8' }}
        connectionLineType="bezier"
      >
        <Background
          variant={BackgroundVariant.Dots}
          color="rgba(255,255,255,.04)"
          gap={28}
          size={1.2}
        />
        <Controls />
        <MiniMap
          nodeColor={miniMapColor}
          nodeStrokeWidth={0}
          style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 10 }}
          maskColor="rgba(0,0,0,.55)"
        />
        <Panel position="top-right" style={{ margin: '8px 8px 0 0' }}>
          <div style={{
            padding: '5px 12px', borderRadius: 8,
            background: 'rgba(14,17,23,.85)', border: '1px solid var(--border)',
            fontSize: 10, color: 'var(--txt3)', backdropFilter: 'blur(8px)',
          }}>
            {nodes.length} node{nodes.length !== 1 ? 's' : ''} · {edges.length} connection{edges.length !== 1 ? 's' : ''}
          </div>
        </Panel>
      </ReactFlow>

      {/* Empty state hint */}
      {nodes.length === 0 && (
        <div style={{
          position: 'absolute', inset: 0, display: 'flex',
          alignItems: 'center', justifyContent: 'center',
          pointerEvents: 'none', zIndex: 5,
        }}>
          <div style={{ textAlign: 'center', opacity: .35 }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>🏗️</div>
            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--txt2)' }}>Empty Canvas</div>
            <div style={{ fontSize: 11, color: 'var(--txt3)', marginTop: 4 }}>
              Click <strong style={{ color: 'var(--txt2)' }}>+ Add Node</strong> in the toolbar to start
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
