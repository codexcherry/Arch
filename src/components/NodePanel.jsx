import { useState, useEffect, useRef } from 'react'
import { useStore } from '../store'
import { TYPE_MAP } from './nodes/CustomNode'
import { NODE_TYPES } from './Toolbar'

export default function NodePanel({ nodeId, onClose }) {
  const activeId = useStore(s => s.activeId)
  const updateNodeDataInStore = useStore(s => s.updateNodeDataInStore)
  const signalDelete = useStore(s => s.signalDelete)
  const loadCanvasData = useStore(s => s.loadCanvasData)
  const openInternalWorksheet = useStore(s => s.openInternalWorksheet)
  const worksheets = useStore(s => s.worksheets)

  const [nodeData, setNodeData] = useState(null)
  const [label, setLabel] = useState('')
  const [description, setDescription] = useState('')
  const [nodeType, setNodeType] = useState('process')
  const [tagInput, setTagInput] = useState('')
  const [tags, setTags] = useState([])
  const [hasInternal, setHasInternal] = useState(false)
  const [saved, setSaved] = useState(false)
  const saveTimer = useRef(null)

  // Load node data async from IndexedDB
  useEffect(() => {
    loadCanvasData(activeId).then(data => {
      const node = data.nodes.find(n => n.id === nodeId)
      if (!node) { onClose(); return }
      setNodeData(node)
      setLabel(node.data.label || '')
      setDescription(node.data.description || '')
      setNodeType(node.data.nodeType || 'process')
      setTags(node.data.tags || [])
      setHasInternal(node.data.hasInternal === true)
    })
  }, [nodeId, activeId])

  const buildPatch = (overrides = {}) => ({
    label, description, nodeType, tags, hasInternal, ...overrides,
  })

  const debouncedSave = (patch) => {
    clearTimeout(saveTimer.current)
    setSaved(false)
    saveTimer.current = setTimeout(async () => {
      await updateNodeDataInStore(nodeId, patch)
      setSaved(true)
      setTimeout(() => setSaved(false), 1500)
    }, 300)
  }

  const handleLabelChange = (v) => { setLabel(v); debouncedSave(buildPatch({ label: v })) }
  const handleDescChange = (v) => { setDescription(v); debouncedSave(buildPatch({ description: v })) }
  const handleTypeChange = (t) => { setNodeType(t); debouncedSave(buildPatch({ nodeType: t })) }
  const handleToggleInternal = () => {
    const next = !hasInternal
    setHasInternal(next)
    debouncedSave(buildPatch({ hasInternal: next }))
  }

  const addTag = (e) => {
    e.preventDefault()
    const t = tagInput.trim()
    if (!t || tags.includes(t)) return
    const next = [...tags, t]
    setTags(next)
    setTagInput('')
    debouncedSave(buildPatch({ tags: next }))
  }
  const removeTag = (tag) => {
    const next = tags.filter(t => t !== tag)
    setTags(next)
    debouncedSave(buildPatch({ tags: next }))
  }

  const handleDelete = () => {
    if (!window.confirm(`Delete "${label}"?`)) return
    onClose()
    signalDelete(nodeId)
  }

  // Check if an internal worksheet already exists for this node
  const internalWs = worksheets.find(w => w.parentWsId === activeId && w.parentNodeId === nodeId)

  const handleOpenInternal = () => {
    onClose()
    openInternalWorksheet(nodeId, label, activeId)
  }

  if (!nodeData) return null
  const s = TYPE_MAP[nodeType] || TYPE_MAP.process
  const selectedType = NODE_TYPES.find(t => t.type === nodeType)

  return (
    <>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 300, background: 'rgba(0,0,0,.22)' }} />
      <div style={{
        position: 'fixed', top: 52, right: 0, bottom: 0, width: 340, zIndex: 301,
        background: '#0e1117', borderLeft: `2px solid ${s.border}44`,
        display: 'flex', flexDirection: 'column', boxShadow: '-8px 0 32px rgba(0,0,0,.5)',
        animation: 'slideIn .2s ease',
      }}>
        <style>{`@keyframes slideIn{from{transform:translateX(100%)}to{transform:translateX(0)}}`}</style>

        {/* Header */}
        <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 10, background: s.bg }}>
          <div style={{ width: 38, height: 38, borderRadius: 10, flexShrink: 0, background: s.bg, border: `1.5px solid ${s.border}44`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>
            {selectedType?.icon || '📦'}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: 1.5, textTransform: 'uppercase', color: s.border, opacity: .8 }}>Node Editor</div>
            <div style={{ fontSize: 12, color: 'var(--txt2)', marginTop: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {label || 'Untitled Node'}
            </div>
          </div>
          {saved && <span style={{ fontSize: 10, color: '#00ff87', fontWeight: 700 }}>✓ saved</span>}
          <button onClick={onClose} style={{ width: 28, height: 28, borderRadius: 8, border: '1px solid var(--border)', background: 'transparent', color: 'var(--txt3)', fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>✕</button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 16px' }}>

          <Field label="Node Title">
            <input value={label} onChange={e => handleLabelChange(e.target.value)} placeholder="Enter node title..." style={inputStyle} />
          </Field>

          <Field label="Description">
            <textarea value={description} onChange={e => handleDescChange(e.target.value)} placeholder="What does this node do? (optional)" rows={3} style={{ ...inputStyle, paddingTop: 8, paddingBottom: 8, lineHeight: 1.5 }} />
          </Field>

          <Field label="Node Type">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
              {NODE_TYPES.map(nt => (
                <TypeChip key={nt.type} nt={nt} selected={nodeType === nt.type} onClick={() => handleTypeChange(nt.type)} />
              ))}
            </div>
          </Field>

          <Field label="Tags">
            {tags.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 8 }}>
                {tags.map(tag => (
                  <span key={tag} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '3px 8px 3px 10px', borderRadius: 20, background: s.bg, color: s.border, border: `1px solid ${s.border}35`, fontSize: 10.5, fontWeight: 600 }}>
                    {tag}
                    <span onClick={() => removeTag(tag)} style={{ cursor: 'pointer', opacity: .6, fontSize: 11 }}>✕</span>
                  </span>
                ))}
              </div>
            )}
            <form onSubmit={addTag} style={{ display: 'flex', gap: 6 }}>
              <input value={tagInput} onChange={e => setTagInput(e.target.value)} placeholder="Add tag..." style={{ ...inputStyle, flex: 1 }} />
              <button type="submit" style={{ padding: '7px 12px', borderRadius: 8, background: 'rgba(0,212,255,.1)', border: '1px solid rgba(0,212,255,.25)', color: 'var(--cyan)', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}>＋</button>
            </form>
          </Field>

          {/* ───── Internal Working Toggle ───── */}
          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14, marginTop: 4 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--txt)', marginBottom: 2 }}>Internal Architecture</div>
                <div style={{ fontSize: 10, color: 'var(--txt3)' }}>Enable to drill into this node's internal flow</div>
              </div>
              {/* Toggle */}
              <div onClick={handleToggleInternal} style={{ width: 38, height: 22, borderRadius: 11, background: hasInternal ? 'rgba(0,212,255,.35)' : 'rgba(255,255,255,.08)', border: `1.5px solid ${hasInternal ? 'var(--cyan)' : 'rgba(255,255,255,.12)'}`, cursor: 'pointer', position: 'relative', transition: '.2s', flexShrink: 0 }}>
                <div style={{ position: 'absolute', top: 2, left: hasInternal ? 16 : 2, width: 14, height: 14, borderRadius: '50%', background: hasInternal ? 'var(--cyan)' : 'rgba(255,255,255,.3)', transition: '.2s', boxShadow: hasInternal ? '0 0 6px rgba(0,212,255,.6)' : 'none' }} />
              </div>
            </div>

            {/* Open/Create button — only visible when toggled on */}
            {hasInternal && (
              <button
                onClick={handleOpenInternal}
                style={{
                  width: '100%', padding: '10px 0',
                  background: internalWs ? 'rgba(0,212,255,.12)' : 'rgba(255,255,255,.03)',
                  border: `1px solid ${internalWs ? 'rgba(0,212,255,.4)' : 'rgba(255,255,255,.1)'}`,
                  borderRadius: 9, color: internalWs ? 'var(--cyan)' : 'var(--txt2)',
                  fontSize: 12, fontWeight: 700, cursor: 'pointer', transition: '.15s',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(0,212,255,.2)'; e.currentTarget.style.borderColor = 'var(--cyan)'; e.currentTarget.style.color = 'var(--cyan)' }}
                onMouseLeave={e => { e.currentTarget.style.background = internalWs ? 'rgba(0,212,255,.12)' : 'rgba(255,255,255,.03)'; e.currentTarget.style.borderColor = internalWs ? 'rgba(0,212,255,.4)' : 'rgba(255,255,255,.1)'; e.currentTarget.style.color = internalWs ? 'var(--cyan)' : 'var(--txt2)' }}
              >
                <span>{internalWs ? '🔗' : '⬡'}</span>
                {internalWs ? 'Open Internal Architecture' : 'Create Internal Architecture'}
                <span style={{ opacity: .6 }}>→</span>
              </button>
            )}
          </div>

          <Field label="Node ID">
            <div style={{ fontSize: 10, color: 'var(--txt3)', fontFamily: 'Consolas, monospace', padding: '6px 10px', background: 'rgba(0,0,0,.2)', borderRadius: 7, border: '1px solid var(--border)', wordBreak: 'break-all' }}>
              {nodeId}
            </div>
          </Field>
        </div>

        {/* Footer */}
        <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border)', display: 'flex', gap: 8 }}>
          <button onClick={handleDelete} style={{ flex: 1, padding: '9px 0', background: 'rgba(255,107,53,.08)', border: '1px solid rgba(255,107,53,.25)', borderRadius: 9, color: '#ff6b35', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,107,53,.18)'}
            onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,107,53,.08)'}
          >🗑 Delete</button>
          <button onClick={onClose} style={{ flex: 1, padding: '9px 0', background: 'rgba(0,212,255,.07)', border: '1px solid rgba(0,212,255,.18)', borderRadius: 9, color: 'var(--cyan)', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(0,212,255,.14)'}
            onMouseLeave={e => e.currentTarget.style.background = 'rgba(0,212,255,.07)'}
          >✓ Done</button>
        </div>
      </div>
    </>
  )
}

const inputStyle = {
  width: '100%', padding: '8px 10px',
  background: 'rgba(255,255,255,.03)', border: '1px solid var(--border)',
  borderRadius: 8, fontSize: 12, color: 'var(--txt)',
}

function Field({ label, children }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--txt3)', marginBottom: 6 }}>{label}</div>
      {children}
    </div>
  )
}

function TypeChip({ nt, selected, onClick }) {
  const [hover, setHover] = useState(false)
  return (
    <div onClick={onClick} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '4px 9px', borderRadius: 20, cursor: 'pointer', background: selected ? `${nt.color}18` : hover ? 'rgba(255,255,255,.04)' : 'transparent', border: `1px solid ${selected ? nt.color + '55' : 'var(--border)'}`, fontSize: 10.5, fontWeight: selected ? 700 : 500, color: selected ? nt.color : 'var(--txt2)', transition: '.12s' }}>
      <span style={{ fontSize: 12 }}>{nt.icon}</span>
      {nt.label}
    </div>
  )
}
