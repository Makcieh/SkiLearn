import type { AppSettings, Goal, Library, LodgeNote, Slope } from '../types/skilearn'
import { demoLibrary } from './demo'

let connection: Promise<IDBDatabase> | undefined
function open() {
  return connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('skilearn', 2)
    request.onupgradeneeded = event => {
      if (event.oldVersion === 1) {
        // Only replace the old demo's short introductory clip, preserving progress and IDs.
        const store = request.transaction!.objectStore('slopes')
        const lookup = store.get('blender')
        lookup.onsuccess = () => {
          const slope: Slope | undefined = lookup.result
          const video = slope?.videos[0]
          if (video?.youtubeId === 'nIoXOplUvAw') {
            video.youtubeId = 'mHnoznNqlis'
            video.youtubeUrl = 'https://www.youtube.com/watch?v=' + video.youtubeId
            store.put(slope)
          }
        }
        return
      }
      const db = request.result
      const slopes = db.createObjectStore('slopes', { keyPath: 'id' })
      const notes = db.createObjectStore('notes', { keyPath: 'id' })
      const settings = db.createObjectStore('settings')
      // The schema and the initial records commit together, only for a new database.
      const library = demoLibrary()
      library.slopes.forEach(slope => slopes.add(slope))
      library.notes.forEach(note => notes.add(note))
      settings.add(library.settings, 'app')
      // Only brand-new libraries need a tour. Keep this device flag separate
      // from preferences so upgrades, restores and demo resets leave it alone.
      settings.add(true, 'tourPending')
    }
    request.onerror = () => {
      connection = undefined
      reject(request.error)
    }
    request.onsuccess = () => {
      const db = request.result
      db.onversionchange = () => {
        db.close()
        connection = undefined
      }
      resolve(db)
    }
  })
}

function committed(tx: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error)
  })
}

// Read, reconcile and write inside a single transaction. The final read's
// callback runs while IndexedDB still accepts requests, including on mobile.
async function snapshot(transform?: (current: Library) => Library): Promise<Library> {
  const db = await open()
  const tx = db.transaction(['slopes', 'notes', 'settings'], transform ? 'readwrite' : 'readonly')
  const slopes = tx.objectStore('slopes')
  const notes = tx.objectStore('notes')
  const settings = tx.objectStore('settings')
  const allSlopes = slopes.getAll()
  const allNotes = notes.getAll()
  // A separate key keeps existing offline clients on the same IndexedDB version.
  const goals = settings.get('goals')
  const config = settings.get('app')
  let result: Library
  config.onsuccess = () => {
    const current = { goals: goals.result ?? [], slopes: allSlopes.result, notes: allNotes.result, settings: config.result }
    try {
      result = transform ? transform(current) : current
      if (!transform) return
      slopes.clear()
      notes.clear()
      result.slopes.forEach(s => slopes.add(s))
      result.notes.forEach(n => notes.add(n))
      settings.put(result.goals, 'goals')
      settings.put(result.settings, 'app')
    } catch {
      tx.abort()
    }
  }
  await committed(tx)
  const newest = (a: { createdAt: string }, b: { createdAt: string }) => b.createdAt.localeCompare(a.createdAt)
  result!.goals.sort(newest)
  result!.slopes.sort(newest)
  result!.notes.sort(newest)
  return result!
}

export const storageService = {
  load: () => snapshot(),
  async needsTour() {
    const db = await open()
    const tx = db.transaction('settings', 'readonly')
    const request = tx.objectStore('settings').get('tourPending')
    await committed(tx)
    return request.result === true
  },
  async dismissTour() {
    const db = await open()
    const tx = db.transaction('settings', 'readwrite')
    tx.objectStore('settings').delete('tourPending')
    await committed(tx)
  },
  updateLibrary: (transform: (data: Library) => Library) => snapshot(transform),
  async markBackup(lastBackupAt: string) {
    const db = await open()
    const tx = db.transaction('settings', 'readwrite')
    const store = tx.objectStore('settings')
    const query = store.get('app')
    query.onsuccess = () => store.put({ ...query.result, lastBackupAt }, 'app')
    await committed(tx)
  },
  async deleteSlope(id: string) {
    const db = await open()
    const tx = db.transaction(['slopes','notes'], 'readwrite')
    const slopes = tx.objectStore('slopes')
    const notes = tx.objectStore('notes')
    const lookup = slopes.get(id)
    const changed = new Map<string, LodgeNote>()
    const updatedAt = new Date().toISOString()
    lookup.onsuccess = () => {
      const slope: Slope | undefined = lookup.result
      if (!slope) return
      const cursor = notes.openCursor()
      cursor.onsuccess = () => {
        const entry = cursor.result
        if (!entry) return
        const note: LodgeNote = entry.value
        if (note.slopeId === id) {
          const video = slope.videos.find(v => v.id === note.videoId)
          const saved = { ...note, updatedAt, slopeId: undefined, videoId: undefined }
          if (note.type === 'timestamp') {
            if (!video?.youtubeId) { tx.abort(); return }
            saved.archivedVideo = { youtubeId: video.youtubeId, title: slope.title }
          }
          entry.update(saved)
          changed.set(saved.id, saved)
        }
        entry.continue()
      }
      slopes.delete(id)
    }
    await committed(tx)
    return changed
  },
  async saveSlope(slope: Slope, creating = false) {
    const db = await open()
    const tx = db.transaction('slopes', 'readwrite')
    const store = tx.objectStore('slopes')
    if (creating) store.add(slope)
    else {
      // A late player or AI update from another tab must not recreate a deleted slope.
      const found = store.getKey(slope.id)
      found.onsuccess = () => {
        if (found.result !== undefined) store.put(slope)
        else tx.abort()
      }
    }
    await committed(tx)
  },
  async saveGoal(previous: Goal | undefined, next: Goal | undefined): Promise<Goal[]> {
    const db = await open()
    const tx = db.transaction('settings', 'readwrite')
    const store = tx.objectStore('settings')
    const request = store.get('goals')
    let goals: Goal[] = []
    request.onsuccess = () => {
      goals = request.result ?? []
      const index = goals.findIndex(g => g.id === (previous ?? next)?.id)
      // Don't overwrite a newer edit or resurrect a goal deleted in another tab.
      if (goals[index]?.updatedAt !== previous?.updatedAt) return tx.abort()
      if (!next) goals.splice(index, 1)
      else if (index < 0) goals.unshift(next)
      else goals[index] = next
      store.put(goals, 'goals')
    }
    await committed(tx)
    return goals
  },
  async saveNote(note: LodgeNote) {
    const db = await open()
    const tx = db.transaction('notes', 'readwrite')
    tx.objectStore('notes').put(note)
    await committed(tx)
  },
  async deleteNote(id: string) {
    const db = await open()
    const tx = db.transaction('notes', 'readwrite')
    tx.objectStore('notes').delete(id)
    await committed(tx)
  },
  async saveSettings(settings: AppSettings) {
    const db = await open()
    const tx = db.transaction('settings', 'readwrite')
    tx.objectStore('settings').put(settings, 'app')
    await committed(tx)
  },
}
