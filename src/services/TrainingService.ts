import dayjs from 'dayjs'
import StorageRepository from './StorageRepository'

export type Interval = {
  id: string
  label: string
  soundId?: string | number
  interval: number
}

export type Training = {
  id: string
  label: string
  description?: string
  dateToRun?: string
  categoryId?: number
  intervals?: Interval[]
}

class TrainingService {
  private trainings: Training[] = []
  private repo = new StorageRepository()

  constructor() {
    // load via repository (which handles migrations/versions)
    const loaded = this.repo.load()
    if (loaded && Array.isArray(loaded) && loaded.length > 0) {
      this.trainings = loaded
      return
    }

    // fallback sample data
    this.trainings = [
      {
        id: '1',
        label: 'Крия 10 тел',
        description: 'Упражнения',
        categoryId: 1,
        dateToRun: dayjs().add(2, 'day').hour(10).minute(0).toISOString(),
        intervals: [
          { id: 'i1', label: 'Упражнение 1', soundId: 1, interval: 200 },
          { id: 'i2', label: 'Перерыв', soundId: 1, interval: 100 },
        ],
      },
      {
        id: '2',
        label: 'Дыхание Сатори',
        description: 'Упражнения',
        categoryId: 3,
        dateToRun: dayjs().add(4, 'day').hour(18).minute(0).toISOString(),
        intervals: [
          { id: 'i3', label: 'Дыхание', soundId: 2, interval: 300 },
        ],
      },
    ]
    this.save()
  }

  private save() {
    this.repo.save(this.trainings)
  }

  exportData(): string {
    return this.repo.export(this.trainings)
  }

  importData(json: string) {
    const imported = this.repo.import(json)
    this.trainings = imported
    this.save()
  }

  async list(): Promise<Training[]> {
    return [...this.trainings]
  }

  async add(training: Omit<Training, 'id'>): Promise<Training> {
    const t: Training = { ...training, id: String(Date.now()) }
    this.trainings.push(t)
    this.save()
    return t
  }

  async update(id: string, data: Partial<Training>): Promise<Training | null> {
    const idx = this.trainings.findIndex((t) => t.id === id)
    if (idx === -1) return null
    this.trainings[idx] = { ...this.trainings[idx], ...data }
    this.save()
    return this.trainings[idx]
  }

  async delete(id: string): Promise<boolean> {
    const before = this.trainings.length
    this.trainings = this.trainings.filter((t) => t.id !== id)
    const changed = this.trainings.length < before
    if (changed) this.save()
    return changed
  }

  async getByDate(date: string): Promise<Training[]> {
    const target = dayjs(date)
    return this.trainings.filter((t) => t.dateToRun && dayjs(t.dateToRun).isSame(target, 'day'))
  }

  async addInterval(trainingId: string, interval: Interval): Promise<Interval | null> {
    const t = this.trainings.find((x) => x.id === trainingId)
    if (!t) return null
    const iv = { ...interval, id: String(Date.now()) }
    t.intervals = t.intervals || []
    t.intervals.push(iv)
    this.save()
    return iv
  }

  async updateInterval(trainingId: string, intervalId: string, data: Partial<Interval>): Promise<Interval | null> {
    const t = this.trainings.find((x) => x.id === trainingId)
    if (!t || !t.intervals) return null
    const idx = t.intervals.findIndex((i) => i.id === intervalId)
    if (idx === -1) return null
    t.intervals[idx] = { ...t.intervals[idx], ...data }
    this.save()
    return t.intervals[idx]
  }

  async deleteInterval(trainingId: string, intervalId: string): Promise<boolean> {
    const t = this.trainings.find((x) => x.id === trainingId)
    if (!t || !t.intervals) return false
    const before = t.intervals.length
    t.intervals = t.intervals.filter((i) => i.id !== intervalId)
    const changed = t.intervals.length < before
    if (changed) this.save()
    return changed
  }

  async startTraining(id: string): Promise<void> {
    // delegate to runner service
    const t = this.trainings.find((x) => x.id === id)
    if (!t) return
    // lazy import runner to avoid circular dependencies
    const { runner } = await import('./RunnerService')
    runner.start(t)
  }
}

export default new TrainingService()
