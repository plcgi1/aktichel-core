// Simple LocalStorage repository with versioning, migrations, import/export
type RawStored = { version: number; trainings: any[] } | any[]

const DATA_KEY = 'actichel_data'
const CURRENT_VERSION = 1

export default class StorageRepository {
  load(): any[] {
    if (typeof window === 'undefined') return []
    const raw = window.localStorage.getItem(DATA_KEY)
    if (!raw) return []
    try {
      const parsed: RawStored = JSON.parse(raw)
      // legacy format: array of trainings
      if (Array.isArray(parsed)) {
        // migrate to v1
        this.save(parsed)
        return parsed
      }
      if (parsed && typeof parsed === 'object') {
        if ((parsed as any).version === CURRENT_VERSION && Array.isArray((parsed as any).trainings)) {
          return (parsed as any).trainings
        }
        // If unknown version, try best-effort
        if (Array.isArray((parsed as any).trainings)) {
          // wrap into current
          this.save((parsed as any).trainings)
          return (parsed as any).trainings
        }
      }
    } catch (e) {
      // parse error - fallthrough
    }
    return []
  }

  save(trainings: any[]) {
    if (typeof window === 'undefined') return
    try {
      const payload = { version: CURRENT_VERSION, trainings }
      window.localStorage.setItem(DATA_KEY, JSON.stringify(payload))
    } catch (e) {
      // ignore storage errors
    }
  }

  export(trainings: any[]): string {
    const payload = { version: CURRENT_VERSION, trainings }
    try {
      return JSON.stringify(payload, null, 2)
    } catch (e) {
      return '{}'
    }
  }

  import(json: string): any[] {
    try {
      const parsed = JSON.parse(json)
      // accept both array and {version, trainings}
      if (Array.isArray(parsed)) {
        this.save(parsed)
        return parsed
      }
      if (parsed && typeof parsed === 'object') {
        if (Array.isArray((parsed as any).trainings)) {
          this.save((parsed as any).trainings)
          return (parsed as any).trainings
        }
      }
    } catch (e) {
      throw new Error('Invalid JSON')
    }
    throw new Error('Unsupported import format')
  }

  clear() {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.removeItem(DATA_KEY)
    } catch (e) {
      // ignore
    }
  }
}
