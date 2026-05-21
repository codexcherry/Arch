import { useState, useRef, useEffect } from 'react'
import { useStore } from '../store'

// Breadcrumb bar shown when inside a child worksheet
export function BreadcrumbBar() {
  const worksheets = useStore(s => s.worksheets)
  const activeId = useStore(s => s.activeId)
  const goToParent = useStore(s => s.goToParent)
  const switchWorksheet = useStore(s => s.switchWorksheet)

  const current = worksheets.find(w => w.id === activeId)
  if (!current?.parentWsId) return null

  const parent = worksheets.find(w => w.id === current.parentWsId)

  const crumbs = []
  let cursor = current
  while (cursor) {
    crumbs.unshift(cursor)
    cursor = cursor.parentWsId ? worksheets.find(w => w.id === cursor.parentWsId) : null
  }

  return (
    <div style={{
      height: 32, background: 'rgba(10,13,18,.98)',
      borderBottom: '1px solid rgba(0,212,255,.08)',
      display: 'flex', alignItems: 'center', padding: '0 14px', gap: 6,
      fontSize: 11, color: 'var(--txt3)',
    }}>
      {crumbs.map((ws, i) => (
        <span key={ws.id} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {i > 0 && <span style={{ opacity: .4 }}>›</span>}
          <span
            onClick={() => i < crumbs.length - 1 && switchWorksheet(ws.id)}
            style={{
              color: i === crumbs.length - 1 ? 'var(--cyan)' : 'var(--txt3)',
              cursor: i < crumbs.length - 1 ? 'pointer' : 'default',
              fontWeight: i === crumbs.length - 1 ? 700 : 400,
            }}
          >
            {i === 0 ? '🏗 ' : (current.parentNodeLabel ? `⬡ ${current.parentNodeLabel}` : ws.name)}
            {i === 0 ? ws.name : ''}
          </span>
        </span>
      ))}
      <span style={{ marginLeft: 8, padding: '2px 8px', borderRadius: 6, background: 'rgba(0,212,255,.06)', border: '1px solid rgba(0,212,255,.15)', color: 'rgba(0,212,255,.7)', fontSize: 9, fontWeight: 700, letterSpacing: 1 }}>
        INTERNAL
      </span>
      <button
        onClick={goToParent}
        style={{
          marginLeft: 'auto', padding: '3px 10px', borderRadius: 7,
          background: 'transparent', border: '1px solid var(--border)',
          color: 'var(--txt3)', fontSize: 10, cursor: 'pointer', transition: '.15s',
        }}
        onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(0,212,255,.35)'; e.currentTarget.style.color = 'var(--cyan)' }}
        onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--txt3)' }}
      >
        ← Back to {parent?.name || 'Parent'}
      </button>
    </div>
  )
}

export const NODE_TYPES = [
  { type: 'process',  label: 'Process',    color: '#00d4ff', icon: '⚙️',  desc: 'A processing step'      },
  { type: 'ai',       label: 'AI Model',   color: '#a855f7', icon: '🧠',  desc: 'ML / AI component'      },
  { type: 'data',     label: 'Data',       color: '#00ff87', icon: '📊',  desc: 'Dataset / dataflow'     },
  { type: 'input',    label: 'Input',      color: '#ff6b35', icon: '📥',  desc: 'Entry point'            },
  { type: 'output',   label: 'Output',     color: '#ffd700', icon: '📤',  desc: 'Result / exit point'    },
  { type: 'storage',  label: 'Storage',    color: '#4facfe', icon: '💾',  desc: 'Database / vector store'},
  { type: 'api',      label: 'API',        color: '#f472b6', icon: '🌐',  desc: 'External service'       },
  { type: 'logic',    label: 'Logic',      color: '#a3e635', icon: '🔀',  desc: 'Conditional / router'   },
  { type: 'embed',    label: 'Embedding',  color: '#818cf8', icon: '🔢',  desc: 'Vector embedding'       },
  { type: 'custom',   label: 'Custom',     color: '#94a3b8', icon: '📦',  desc: 'Custom block'           },
]

let _nc = 0

export default function Toolbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [clearConfirm, setClearConfirm] = useState(false)
  const menuRef = useRef(null)
  const queueNode = useStore(s => s.queueNode)
  const clearCanvas = useStore(s => s.clearCanvas)

  // Close menu on outside click
  useEffect(() => {
    if (!menuOpen) return
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [menuOpen])

  const handleAdd = (nt) => {
    const offset = (_nc % 8) * 28
    queueNode({
      id: `node-${Date.now()}-${++_nc}`,
      type: 'ainode',
      position: { x: 220 + offset, y: 160 + offset },
      data: { label: `${nt.label} Node`, description: '', nodeType: nt.type, tags: [] },
    })
    setMenuOpen(false)
  }

  const handleClear = () => {
    clearCanvas()
    setClearConfirm(false)
  }

  return (
    <div style={{
      height: 52,
      background: 'rgba(14,17,23,.97)',
      borderBottom: '1px solid var(--border)',
      display: 'flex',
      alignItems: 'center',
      padding: '0 14px',
      gap: 8,
      flexShrink: 0,
      backdropFilter: 'blur(16px)',
      zIndex: 200,
      position: 'relative',
    }}>
      {/* Brand */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginRight: 6 }}>
        <span style={{ fontSize: 18 }}>🏗️</span>
        <span style={{
          fontSize: 13, fontWeight: 800,
          background: 'linear-gradient(90deg,#00d4ff,#a855f7)',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
        }}>Architecture Builder</span>
      </div>

      <Divider />

      {/* Add Node */}
      <div ref={menuRef} style={{ position: 'relative' }}>
        <Btn primary onClick={() => setMenuOpen(v => !v)}>
          <span style={{ fontSize: 14 }}>＋</span> Add Node
        </Btn>

        {menuOpen && (
          <div style={{
            position: 'absolute', top: 'calc(100% + 6px)', left: 0,
            background: '#161b22', border: '1px solid var(--border)',
            borderRadius: 12, padding: 6, zIndex: 999,
            width: 210, boxShadow: '0 12px 40px rgba(0,0,0,.6)',
          }}>
            <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: 2, color: 'var(--txt3)', textTransform: 'uppercase', padding: '4px 10px 6px' }}>
              Node Types
            </div>
            {NODE_TYPES.map(nt => (
              <MenuItem key={nt.type} nt={nt} onClick={() => handleAdd(nt)} />
            ))}
          </div>
        )}
      </div>

      {/* Clear */}
      {clearConfirm ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 11, color: 'var(--txt2)' }}>Clear all nodes?</span>
          <Btn danger onClick={handleClear}>Yes, clear</Btn>
          <Btn onClick={() => setClearConfirm(false)}>Cancel</Btn>
        </div>
      ) : (
        <Btn onClick={() => setClearConfirm(true)}>🗑 Clear Canvas</Btn>
      )}

      <Divider />

      {/* Hint */}
      <span style={{ fontSize: 10.5, color: 'var(--txt3)' }}>
        Drag nodes · Connect handles · Click node to edit · Backspace to delete
      </span>
    </div>
  )
}

function Divider() {
  return <div style={{ width: 1, height: 26, background: 'var(--border)', flexShrink: 0 }} />
}

function Btn({ children, onClick, primary, danger, style = {} }) {
  const [hover, setHover] = useState(false)
  const base = {
    display: 'flex', alignItems: 'center', gap: 5,
    padding: '6px 12px', borderRadius: 9,
    fontSize: 12, fontWeight: 600, cursor: 'pointer',
    border: primary ? '1px solid rgba(0,212,255,.3)' : danger ? '1px solid rgba(255,107,53,.3)' : '1px solid var(--border)',
    background: primary
      ? hover ? 'rgba(0,212,255,.18)' : 'rgba(0,212,255,.1)'
      : danger
      ? hover ? 'rgba(255,107,53,.18)' : 'rgba(255,107,53,.09)'
      : hover ? 'rgba(255,255,255,.06)' : 'rgba(255,255,255,.03)',
    color: primary ? '#00d4ff' : danger ? '#ff6b35' : 'var(--txt2)',
    transition: '.15s',
    ...style,
  }
  return (
    <button onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} onClick={onClick} style={base}>
      {children}
    </button>
  )
}

function MenuItem({ nt, onClick }) {
  const [hover, setHover] = useState(false)
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: 'flex', alignItems: 'center', gap: 9,
        padding: '7px 10px', borderRadius: 8, cursor: 'pointer',
        background: hover ? 'rgba(255,255,255,.05)' : 'transparent',
        transition: '.12s',
      }}
    >
      <span style={{
        width: 28, height: 28, borderRadius: 7, flexShrink: 0,
        background: `${nt.color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14,
      }}>{nt.icon}</span>
      <div>
        <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--txt)' }}>{nt.label}</div>
        <div style={{ fontSize: 9.5, color: 'var(--txt3)' }}>{nt.desc}</div>
      </div>
      <div style={{ marginLeft: 'auto', width: 7, height: 7, borderRadius: '50%', background: nt.color, flexShrink: 0 }} />
    </div>
  )
}
