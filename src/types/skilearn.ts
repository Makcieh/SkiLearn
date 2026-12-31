const illustrations = ['flag','chess','coffee','design','code','camera','camp','cube','crane','blender'] as const
export const artworkOptions = ['auto','thumbnail', ...illustrations] as const
export const goalArt = ['lift','lodge', ...illustrations] as const
export type GoalCover = typeof goalArt[number] | 'none' | { photo: string }
export type Artwork = typeof artworkOptions[number]

export interface Slope {
  artwork?: Artwork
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

export type DifficultyMode = 'auto' | Slope['tier']
export interface Difficulty {
  tier: Slope['tier']
  reason: string
}

export interface VideoSource {
  difficultyMode?: DifficultyMode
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
  difficulty?: Difficulty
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
  archivedVideo?: { youtubeId: string, title: string }
  createdAt: string
  updatedAt?: string
}

export interface AppSettings {
  hostedCoach?: boolean
  skyTheme: 'auto' | 'shuffle' | 'dawn' | 'day' | 'sunset' | 'aurora'
  geminiApiKey: string
  geminiModel: string
  demoMode: boolean
  inactivityDays: number
  lastBackupAt?: string
}

export interface GoalStep {
  id: string
  title: string
  updatedAt: string
  completedAt?: string
}

export interface Goal {
  cover?: GoalCover
  id: string
  title: string
  createdAt: string
  updatedAt: string
  targetDate?: string
  // Goals without steps can be checked off directly.
  completedAt?: string
  steps: GoalStep[]
}

export interface Library {
  goals: Goal[]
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
