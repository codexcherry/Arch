import { Handle, Position } from 'reactflow'
import { memo } from 'react'
import { useStore } from '../../store'

const TYPE_MAP = {
  process:  { border: '#00d4ff', bg: 'rgba(0,212,255,.12)',   icon: '⚙️'  },
  ai:       { border: '#a855f7', bg: 'rgba(168,85,247,.12)',  icon: '🧠'  },
  data:     { border: '#00ff87', bg: 'rgba(0,255,135,.12)',   icon: '📊'  },
  input:    { border: '#ff6b35', bg: 'rgba(255,107,53,.12)',  icon: '📥'  },
  output:   { border: '#ffd700', bg: 'rgba(255,215,0,.12)',   icon: '📤'  },
  storage:  { border: '#4facfe', bg: 'rgba(79,172,254,.12)',  icon: '💾'  },
  api:      { border: '#f472b6', bg: 'rgba(244,114,182,.12)', icon: '🌐'  },
  logic:    { border: '#a3e635', bg: 'rgba(163,230,53,.12)',  icon: '🔀'  },
  embed:    { border: '#818cf8', bg: 'rgba(129,140,248,.12)', icon: '🔢'  },
  custom:   { border: '#94a3b8', bg: 'rgba(148,163,184,.12)', icon: '📦'  },
}

function CustomNode({ id, data, selected }) {
  const s = TYPE_MAP[data.nodeType] || TYPE_MAP.process
  const openInternalWorksheet = useStore(st => st.openInternalWorksheet)
  const activeId = useStore(st => st.activeId)
  const worksheets = useStore(st => st.worksheets)
  const hasInternal = data.hasInternal === true
  const alreadyExists = hasInternal && worksheets.some(w => w.parentWsId === activeId && w.parentNodeId === id)

  const handleStyle = {
    background: s.border,
    border: `2px solid ${s.border}`,
    width: 10, height: 10,
    borderRadius: '50%',
  }

  return (
    <div style={{
      minWidth: 200,
      maxWidth: 280,
      background: '#161b22',
      borderRadius: 13,
      border: `1.5px solid ${selected ? s.border : 'rgba(255,255,255,.08)'}`,
      borderLeft: `3px solid ${s.border}`,
      boxShadow: selected
        ? `0 0 0 1px ${s.border}44, 0 4px 24px rgba(0,0,0,.4)`
        : '0 2px 12px rgba(0,0,0,.3)',
      fontFamily: "'Segoe UI', system-ui, sans-serif",
      overflow: 'hidden',
      transition: 'border-color .15s, box-shadow .15s',
      position: 'relative',
    }}>
      <Handle type="target" position={Position.Top} style={handleStyle} />
      <Handle type="target" id="left" position={Position.Left} style={handleStyle} />

      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '12px 14px 10px' }}>
        <div style={{
          width: 34, height: 34, borderRadius: 9, flexShrink: 0,
          background: s.bg, display: 'flex', alignItems: 'center',
          justifyContent: 'center', fontSize: 17, marginTop: 1,
        }}>{s.icon}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: '#e2e8f0', lineHeight: 1.35, wordBreak: 'break-word' }}>
            {data.label || 'Untitled Node'}
          </div>
          {data.description && (
            <div style={{ fontSize: 10.5, color: '#8da0bc', marginTop: 3, lineHeight: 1.5, wordBreak: 'break-word' }}>
              {data.description}
            </div>
          )}
        </div>
      </div>

      {data.tags && data.tags.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, padding: '0 14px 8px' }}>
          {data.tags.map((tag, i) => (
            <span key={i} style={{
              fontSize: 9, fontWeight: 700, padding: '2px 7px', borderRadius: 20,
              background: s.bg, color: s.border, border: `1px solid ${s.border}30`,
            }}>{tag}</span>
          ))}
        </div>
      )}

      {/* Show "Open Internal" button only if user enabled it in Node Editor */}
      {hasInternal && (
        <div
          onClick={(e) => { e.stopPropagation(); openInternalWorksheet(id, data.label || 'Node', activeId) }}
          style={{
            margin: '0 14px 12px',
            padding: '5px 10px',
            borderRadius: 7,
            background: `${s.border}12`,
            border: `1px solid ${s.border}45`,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <span style={{ fontSize: 11 }}>🔗</span>
          <span style={{ fontSize: 10, fontWeight: 700, color: s.border, letterSpacing: .2 }}>
            {alreadyExists ? 'Open Internal Architecture' : 'Create Internal Architecture'}
          </span>
          <span style={{ marginLeft: 'auto', fontSize: 10, color: s.border, opacity: .7 }}>→</span>
        </div>
      )}

      <div style={{
        position: 'absolute', top: 8, right: 10,
        fontSize: 8.5, fontWeight: 800, letterSpacing: .5, textTransform: 'uppercase',
        color: s.border, opacity: .6,
      }}>{data.nodeType || 'process'}</div>

      <Handle type="source" id="right" position={Position.Right} style={handleStyle} />
      <Handle type="source" position={Position.Bottom} style={handleStyle} />
    </div>
  )
}

export default memo(CustomNode)
export { TYPE_MAP }
