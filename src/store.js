import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { dbSave, dbLoad, dbDelete, dbDuplicate } from './db'

let _seq = 0
const uid = () => `id-${Date.now()}-${++_seq}`

const makeWorksheet = (name, opts = {}) => ({
  id: uid(),
  name,
  createdAt: Date.now(),
  parentWsId: opts.parentWsId || null,
  parentNodeId: opts.parentNodeId || null,
  parentNodeLabel: opts.parentNodeLabel || null,
})

const DEFAULT_WS = makeWorksheet('My First Architecture')

export const useStore = create(
  persist(
    (set, get) => ({
      worksheets: [DEFAULT_WS],
      activeId: DEFAULT_WS.id,
      selectedNodeId: null,
      pendingNode: null,
      clearSignal: 0,
      deleteSignal: null,
      pendingNodeUpdate: null,

      addWorksheet() {
        const ws = makeWorksheet(`Architecture ${get().worksheets.length + 1}`)
        dbSave(ws.id, [], [])
        set(s => ({ worksheets: [...s.worksheets, ws], activeId: ws.id, selectedNodeId: null }))
      },

      switchWorksheet(id) {
        set({ activeId: id, selectedNodeId: null, pendingNode: null })
      },

      renameWorksheet(id, name) {
        set(s => ({ worksheets: s.worksheets.map(w => w.id === id ? { ...w, name } : w) }))
      },

      async deleteWorksheet(id) {
        await dbDelete(id)
        set(s => {
          const rest = s.worksheets.filter(w => w.id !== id)
          if (rest.length === 0) {
            const fresh = makeWorksheet('Architecture 1')
            dbSave(fresh.id, [], [])
            return { worksheets: [fresh], activeId: fresh.id, selectedNodeId: null }
          }
          const newActive = s.activeId === id ? rest[rest.length - 1].id : s.activeId
          return { worksheets: rest, activeId: newActive, selectedNodeId: null }
        })
      },

      async duplicateWorksheet(id) {
        const src = get().worksheets.find(w => w.id === id)
        if (!src) return
        const copy = makeWorksheet(src.name + ' (Copy)')
        await dbDuplicate(id, copy.id)
        set(s => ({ worksheets: [...s.worksheets, copy], activeId: copy.id }))
      },

      openInternalWorksheet(nodeId, nodeLabel, fromWsId) {
        const wsId = fromWsId || get().activeId
        const { worksheets } = get()
        const existing = worksheets.find(w => w.parentWsId === wsId && w.parentNodeId === nodeId)
        if (existing) {
          set({ activeId: existing.id, selectedNodeId: null })
          return
        }
        const ws = makeWorksheet(
          `${nodeLabel || 'Node'} — Internal`,
          { parentWsId: wsId, parentNodeId: nodeId, parentNodeLabel: nodeLabel }
        )
        dbSave(ws.id, [], [])
        set(s => ({ worksheets: [...s.worksheets, ws], activeId: ws.id, selectedNodeId: null }))
      },

      goToParent() {
        const { activeId, worksheets } = get()
        const cur = worksheets.find(w => w.id === activeId)
        if (cur?.parentWsId) set({ activeId: cur.parentWsId, selectedNodeId: null })
      },

      queueNode(node) { set({ pendingNode: node }) },
      consumePendingNode() { set({ pendingNode: null }) },

      clearCanvas() {
        dbSave(get().activeId, [], [])
        set(s => ({ clearSignal: s.clearSignal + 1, selectedNodeId: null }))
      },

      signalDelete(nodeId) { set({ deleteSignal: nodeId, selectedNodeId: null }) },
      consumeDeleteSignal() { set({ deleteSignal: null }) },

      async updateNodeDataInStore(nodeId, patch) {
        const { activeId } = get()
        const data = await dbLoad(activeId)
        const nodes = data.nodes.map(n =>
          n.id === nodeId ? { ...n, data: { ...n.data, ...patch } } : n
        )
        await dbSave(activeId, nodes, data.edges)
        set(() => ({ pendingNodeUpdate: { nodeId, patch, t: Date.now() } }))
      },
      consumeNodeUpdate() { set({ pendingNodeUpdate: null }) },

      setSelectedNode(id) { set({ selectedNodeId: id }) },

      saveCurrentCanvas(nodes, edges) {
        dbSave(get().activeId, nodes, edges)
      },

      loadCanvasData(id) {
        return dbLoad(id)
      },
    }),
    {
      name: 'ai-arch-builder-v1',
      partialize: (s) => ({ worksheets: s.worksheets, activeId: s.activeId }),
    }
  )
)
