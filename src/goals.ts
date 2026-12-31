import type { Goal, GoalCover, Library } from './types/skilearn'

export function achievedAt(goal: Goal) {
  if (!goal.steps.length) return goal.completedAt
  if (goal.steps.some(step => !step.completedAt)) return undefined
  return goal.steps.reduce((last, step) => step.completedAt! > last ? step.completedAt! : last, '')
}

export interface Achievement {
  cover?: GoalCover
  key: string
  kind: 'Goal' | 'Step' | 'Slope' | 'Checkpoint'
  title: string
  parent?: string
  date: string
}

// Derive the log from current progress so undoing a check removes its entry.
export function achievements({ goals, slopes }: Library) {
  const list: Achievement[] = []
  for (const goal of goals) {
    const date = achievedAt(goal)
    if (date) list.push({ key: goal.id, kind: 'Goal', cover: goal.cover, title: goal.title, date })
    for (const step of goal.steps) {
      if (step.completedAt) list.push({ key: goal.id + '/' + step.id, kind: 'Step',
        title: step.title, parent: goal.title, date: step.completedAt })
    }
  }
  for (const slope of slopes) {
    const sample = ['cube', 'crane', 'blender'].includes(slope.id)
    let latest = ''
    for (const video of slope.videos) for (const run of video.runs) for (const gate of run.checkpoints) {
      if (!gate.completed || (sample && !gate.progressUpdatedAt)) continue
      const date = gate.completedAt ?? gate.progressUpdatedAt ?? slope.lastPracticedAt
      if (date > latest) latest = date
      list.push({ key: [slope.id, video.id, run.id, gate.id].join('/'), kind: 'Checkpoint',
        title: gate.title, parent: slope.title, date })
    }
    if (slope.status === 'completed') list.push({ key: 'slope/' + slope.id, kind: 'Slope',
      title: slope.title, date: latest || slope.lastPracticedAt })
  }
  return list.sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
}
