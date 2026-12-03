/** Envoltorio mínimo de IndexedDB basado en promesas (sin dependencias). */

export interface KeyValueStore<T> {
  get(key: string): Promise<T | undefined>
  getAll(): Promise<T[]>
  put(key: string, value: T): Promise<void>
  delete(key: string): Promise<void>
  clear(): Promise<void>
}

const dbCache = new Map<string, Promise<IDBDatabase>>()

function openDatabase(name: string, stores: string[]): Promise<IDBDatabase> {
  const cacheKey = `${name}:${stores.join(',')}`
  let p = dbCache.get(cacheKey)
  if (!p) {
    p = new Promise<IDBDatabase>((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB no está disponible en este navegador.'))
        return
      }
      const req = indexedDB.open(name, 1)
      req.onupgradeneeded = () => {
        for (const s of stores) if (!req.result.objectStoreNames.contains(s)) req.result.createObjectStore(s)
      }
      req.onsuccess = () => {
        const db = req.result
        db.onversionchange = () => db.close()
        resolve(db)
      }
      req.onerror = () => reject(req.error ?? new Error('No se pudo abrir IndexedDB.'))
      req.onblocked = () => reject(new Error('IndexedDB está bloqueada por otra pestaña.'))
    })
    p.catch(() => dbCache.delete(cacheKey))
    dbCache.set(cacheKey, p)
  }
  return p
}

function wrap<R>(req: IDBRequest<R>): Promise<R> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('Error de IndexedDB'))
  })
}

export function createStore<T>(dbName: string, storeName: string, allStores: string[] = [storeName]): KeyValueStore<T> {
  const tx = async (mode: IDBTransactionMode) => {
    const db = await openDatabase(dbName, allStores)
    return db.transaction(storeName, mode).objectStore(storeName)
  }
  return {
    async get(key) {
      return wrap<T | undefined>((await tx('readonly')).get(key))
    },
    async getAll() {
      return wrap<T[]>((await tx('readonly')).getAll())
    },
    async put(key, value) {
      await wrap((await tx('readwrite')).put(value, key))
    },
    async delete(key) {
      await wrap((await tx('readwrite')).delete(key))
    },
    async clear() {
      await wrap((await tx('readwrite')).clear())
    },
  }
}
