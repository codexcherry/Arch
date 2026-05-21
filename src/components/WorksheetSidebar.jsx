import { useState } from 'react'
import { useStore } from '../store'

export default function WorksheetSidebar() {
  const worksheets = useStore(s => s.worksheets)
  const activeId = useStore(s => s.activeId)
  const { addWorksheet, switchWorksheet, renameWorksheet, deleteWorksheet, duplicateWorksheet } = useStore()

  const [editingId, setEditingId] = useState(null)
  const [editName, setEditName] = useState('')

  const startRename = (ws, e) => {
    e.stopPropagation()
    setEditingId(ws.id)
    setEditName(ws.name)
  }

  const commitRename = () => {
    if (editName.trim()) renameWorksheet(editingId, editName.trim())
    setEditingId(null)
  }

  const handleDelete = (id, e) => {
    e.stopPropagation()
    if (worksheets.length === 1) {
      if (!window.confirm('This is the last worksheet. Delete it anyway? A new blank one will be created.')) return
    }
    deleteWorksheet(id)
  }

  return (
    <div style={{
      width: 248,
      background: '#0e1117',
      borderRight: '1px solid var(--border)',
      display: 'flex',
      flexDirection: 'column',
      flexShrink: 0,
    }}>
      {/* Header */}
      <div style={{ padding: '14px 14px 10px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: 2.5, color: 'var(--txt3)', textTransform: 'uppercase', marginBottom: 10 }}>
          📋 Worksheets
        </div>
        <button
          onClick={addWorksheet}
          style={{
            width: '100%', padding: '8px 0',
            background: 'rgba(0,212,255,.05)',
            border: '1px dashed rgba(0,212,255,.22)',
            borderRadius: 9, color: 'rgba(0,212,255,.75)',
            fontSize: 11, fontWeight: 700, cursor: 'pointer', transition: '.2s',
          }}
          onMouseEnter={e => e.currentTarget.style.background = 'rgba(0,212,255,.1)'}
          onMouseLeave={e => e.currentTarget.style.background = 'rgba(0,212,255,.05)'}
        >
          ＋ New Worksheet
        </button>
      </div>

      {/* List — top-level worksheets only; children shown indented */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '8px 8px' }}>
        {worksheets.filter(w => !w.parentWsId).map(ws => (
          <div key={ws.id}>
            <WorksheetItem
              ws={ws}
              active={ws.id === activeId}
              editing={editingId === ws.id}
              editName={editName}
              onNameChange={setEditName}
              onSwitch={() => switchWorksheet(ws.id)}
              onStartRename={(e) => startRename(ws, e)}
              onCommitRename={commitRename}
              onDuplicate={(e) => { e.stopPropagation(); duplicateWorksheet(ws.id) }}
              onDelete={(e) => handleDelete(ws.id, e)}
            />
            {/* Child worksheets (internal architectures) */}
            {worksheets.filter(c => c.parentWsId === ws.id).map(child => (
              <div key={child.id} style={{ marginLeft: 18, borderLeft: '1px solid rgba(0,212,255,.12)', paddingLeft: 4 }}>
                <WorksheetItem
                  ws={child}
                  active={child.id === activeId}
                  editing={editingId === child.id}
                  editName={editName}
                  isChild
                  onNameChange={setEditName}
                  onSwitch={() => switchWorksheet(child.id)}
                  onStartRename={(e) => startRename(child, e)}
                  onCommitRename={commitRename}
                  onDuplicate={(e) => { e.stopPropagation(); duplicateWorksheet(child.id) }}
                  onDelete={(e) => handleDelete(child.id, e)}
                />
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Footer */}
      <div style={{ padding: '10px 14px', borderTop: '1px solid var(--border)', fontSize: 10, color: 'var(--txt3)', lineHeight: 1.6 }}>
        <div>{worksheets.length} worksheet{worksheets.length !== 1 ? 's' : ''}</div>
        <div style={{ marginTop: 2, opacity: .7 }}>Saved locally · auto-persisted</div>
      </div>
    </div>
  )
}

function WorksheetItem({ ws, active, editing, editName, onNameChange, onSwitch, onStartRename, onCommitRename, onDuplicate, onDelete, isChild }) {
  const [hover, setHover] = useState(false)

  return (
    <div
      onClick={onSwitch}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        padding: '9px 10px 8px',
        borderRadius: 10,
        marginBottom: 3,
        background: active ? 'rgba(0,212,255,.07)' : hover ? 'rgba(255,255,255,.03)' : 'transparent',
        border: active ? '1px solid rgba(0,212,255,.2)' : '1px solid transparent',
        cursor: 'pointer',
        transition: '.15s',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {/* Active dot */}
        <div style={{
          width: 7, height: 7, borderRadius: '50%', flexShrink: 0,
          background: active ? 'var(--cyan)' : (isChild ? 'rgba(0,212,255,.3)' : 'var(--txt3)'),
          boxShadow: active ? '0 0 6px rgba(0,212,255,.5)' : 'none',
          transition: '.2s',
        }} />
        {isChild && !editing && (
          <span style={{ fontSize: 9.5, opacity: .5, flexShrink: 0 }}>⬡</span>
        )}

        {editing ? (
          <input
            autoFocus
            value={editName}
            onChange={e => onNameChange(e.target.value)}
            onBlur={onCommitRename}
            onKeyDown={e => { if (e.key === 'Enter') onCommitRename(); if (e.key === 'Escape') onCommitRename() }}
            onClick={e => e.stopPropagation()}
            style={{
              flex: 1, fontSize: 12, fontWeight: 600, color: 'var(--txt)',
              background: 'rgba(0,212,255,.06)', border: '1px solid rgba(0,212,255,.2)',
              borderRadius: 5, padding: '1px 6px',
            }}
          />
        ) : (
          <span style={{
            flex: 1, fontSize: 12, fontWeight: 600,
            color: active ? 'var(--txt)' : 'var(--txt2)',
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          }}>{ws.name}</span>
        )}

        {/* Action buttons — visible on hover/active */}
        {(hover || active) && !editing && (
          <div style={{ display: 'flex', gap: 3, flexShrink: 0 }} onClick={e => e.stopPropagation()}>
            <IconBtn title="Rename" onClick={onStartRename}>✏️</IconBtn>
            <IconBtn title="Duplicate" onClick={onDuplicate}>⧉</IconBtn>
            <IconBtn title="Delete" onClick={onDelete} danger>🗑</IconBtn>
          </div>
        )}
      </div>

      {/* Meta */}
      <div style={{ fontSize: 9.5, color: 'var(--txt3)', marginTop: 4, marginLeft: 15, display: 'flex', gap: 8 }}>
        <span>{new Date(ws.createdAt).toLocaleDateString()}</span>
        {ws.parentWsId && <span style={{ color: 'rgba(0,212,255,.4)' }}>· internal</span>}
      </div>
    </div>
  )
}

function IconBtn({ title, onClick, children, danger }) {
  const [hover, setHover] = useState(false)
  return (
    <div
      title={title}
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        width: 22, height: 22, borderRadius: 6,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 11, cursor: 'pointer',
        background: hover
          ? (danger ? 'rgba(255,107,53,.25)' : 'rgba(255,255,255,.1)')
          : (danger ? 'rgba(255,107,53,.08)' : 'rgba(255,255,255,.04)'),
        transition: '.12s',
      }}
    >{children}</div>
  )
}
