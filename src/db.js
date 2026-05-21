/**
 * IndexedDB helper — stores per-worksheet canvas data
 * DB: "arch-builder"  Store: "canvases"  Key: worksheetId
 */

const DB_NAME = 'arch-builder'
const STORE = 'canvases'
let _db = null

function openDB() {
  if (_db) return Promise.resolve(_db)
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = (e) => {
      e.target.result.createObjectStore(STORE)
    }
    req.onsuccess = (e) => { _db = e.target.result; resolve(_db) }
    req.onerror = (e) => reject(e.target.error)
  })
}

export async function dbSave(id, nodes, edges) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).put({ nodes, edges }, id)
    tx.oncomplete = resolve
    tx.onerror = (e) => reject(e.target.error)
  })
}

export async function dbLoad(id) {
  const db = await openDB()
  return new Promise((resolve) => {
    const req = db.transaction(STORE, 'readonly').objectStore(STORE).get(id)
    req.onsuccess = () => resolve(req.result || { nodes: [], edges: [] })
    req.onerror = () => resolve({ nodes: [], edges: [] })
  })
}

export async function dbDelete(id) {
  const db = await openDB()
  return new Promise((resolve) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).delete(id)
    tx.oncomplete = resolve
    tx.onerror = resolve
  })
}

export async function dbDuplicate(srcId, destId) {
  const data = await dbLoad(srcId)
  await dbSave(destId, data.nodes, data.edges)
}
