export interface Slope {
  id: string
  title: string
  tier: 'green' | 'blue' | 'diamond'
  status: 'active' | 'hibernated' | 'retired' | 'completed'
  createdAt: string
  updatedAt?: string
  lastPracticedAt: string
  reminderRestartedAt?: string
  videos: VideoSource[]
  activeVideoIndex: number
}

export interface VideoSource {
  kind?: 'topic'
  queries?: string[]
  id: string
  title: string
  youtubeUrl: string
  youtubeId: string
  durationSec: number
  isMarathon: boolean
  customChapters?: boolean
  runs: RunChunk[]
}

export interface RunChunk {
  source?: 'demo' | 'gemini'
  id: string
  label: string
  startSec: number
  endSec: number
  isAnalyzed: boolean
  checkpoints: Checkpoint[]
}

export interface Checkpoint {
  id: string
  title: string
  startSec: number
  endSec: number
  whatHappens?: string
  whyItMatters?: string
  instructions: string
  keyMoves?: string
  gateCheckDrill?: string
  completed: boolean
  completedAt?: string
  progressUpdatedAt?: string
}

export interface LodgeNote {
  id: string
  type: 'spark' | 'timestamp'
  content: string
  slopeId?: string
  videoId?: string
  timestampSec?: number
  createdAt: string
  updatedAt?: string
}

export interface AppSettings {
  skyTheme: 'auto' | 'dawn' | 'day' | 'sunset' | 'aurora'
  geminiApiKey: string
  geminiModel: string
  demoMode: boolean
  inactivityDays: number
  lastBackupAt?: string
}

export interface Library {
  slopes: Slope[]
  notes: LodgeNote[]
  settings: AppSettings
}


export interface PracticeTarget {
  videoId: string
  second?: number
  runId?: string
  gateId?: string
}
