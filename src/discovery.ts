import type { Library, Slope } from './types/skilearn'

export const moods = ['Weekend Trick (<1d)', 'Cozy Craft', 'Deep Mastery'] as const
export type Mood = typeof moods[number]
export interface Suggestion {
  title: string
  tier: Slope['tier']
  mood: Mood
  reason: string
  queries: string[]
}

const [quick, cozy, deep] = moods
type Idea = [string, Suggestion['tier'], Mood, string]
const cube: Idea[] = [
  ['Speedcubing F2L', 'blue', deep, 'Pair a corner and edge to solve two layers together.'],
  ['4x4 Cube', 'diamond', deep, 'Use your 3x3 finish after grouping centers and edges.'],
  ['3-Ball Juggling', 'green', quick, 'Trade cube turns for another hand coordination challenge.'],
]
const model: Idea[] = [
  ['Low-Poly Landscapes', 'blue', cozy, 'Build a mountain scene with a few simple shapes.'],
  ['Blender Lighting', 'blue', quick, 'Use three lights to give a familiar scene a new mood.'],
  ['Geometry Nodes', 'diamond', deep, 'Turn a single mesh into a procedural forest.'],
]
const paper: Idea[] = [
  ['Origami Fox', 'green', quick, 'Reuse familiar diagonal creases to shape a fox’s face and ears.'],
  ['Modular Origami', 'blue', cozy, 'Join individual folds into one geometric sculpture.'],
  ['Paper Kusudama', 'blue', deep, 'Repeat one paper module to form a flower ball.'],
]
const coffee: Idea[] = [
  ['Latte Art Basics', 'green', cozy, 'Practice pouring a heart with a steady stream.'],
  ['Pour-Over Coffee', 'green', quick, 'Try a short morning experiment with grind size and timing.'],
  ['Espresso Dialing', 'blue', deep, 'Learn to balance grind, dose and extraction.'],
]
const art: Idea[] = [
  ['Watercolor Mountains', 'green', cozy, 'Build depth by layering light washes.'],
  ['Contour Drawing', 'green', quick, 'Practice observing shape with a single continuous line.'],
  ['Perspective Sketching', 'blue', deep, 'Give your sketches depth with a vanishing point.'],
]
const yarn: Idea[] = [
  ['Crochet Granny Squares', 'green', cozy, 'Build a blanket one small square at a time.'],
  ['Finger Knitting', 'green', quick, 'Make a cord using just your hands and yarn.'],
  ['Fair Isle Knitting', 'diamond', deep, 'Explore repeating motifs with two colors of yarn.'],
]
const photo: Idea[] = [
  ['Golden Hour Photography', 'green', quick, 'Take the same picture twice as the light changes.'],
  ['Photo Journaling', 'green', cozy, 'Pair a photograph with a handwritten memory.'],
  ['Portrait Lighting', 'blue', deep, 'Control the direction and softness of light.'],
]
const baking: Idea[] = [
  ['Sourdough Bread', 'blue', deep, 'Keep a starter and learn the rhythm of fermentation.'],
  ['Cookie Decorating', 'green', cozy, 'Turn a simple batch of cookies into tiny illustrations.'],
  ['No-Knead Flatbread', 'green', quick, 'Try a small batch using just a few ingredients.'],
]
const interests: [RegExp, Idea[]][] = [
  [/latte|coffee|espresso|cappuccino|barista/i, coffee],
  [/rubik|cubing|\bcube\b/i, cube],
  [/origami|paper|crane/i, paper],
  [/blender|3d model|rendering/i, model],
  [/knit|crochet|yarn|scarf|embroid/i, yarn],
  [/camera|photograph|portrait|photo/i, photo],
  [/draw|sketch|paint|illustrat/i, art],
  [/bak(e|ing)|cookie|bread|dough|pastry/i, baking],
]

function ideasFor(text: string): Idea[] {
  return interests.find(([pattern]) => pattern.test(text))?.[1] ?? []
}

function short(text: string) {
  return sparkSummary(text).slice(0, 54)
}

export function sparkSummary(text: string) {
  const clean = text.replace(/(?:https?:\/\/|www\.)\S+/gi, '').replace(/\S+@\S+/g, '').replace(/\s+/g, ' ').trim()
  return clean.split(/[.!?]\s/)[0].slice(0, 100)
}

function suggestion([title, tier, mood, reason]: Idea, context: string): Suggestion {
  return { title, tier, mood, reason: context + ' ' + reason,
    queries: [title + ' step by step tutorial', title + ' guided practice'] }
}

export function suggestions(library: Library, rotation: number) {
  const { slopes, notes } = library
  const taken = new Set(slopes.map(s => s.title.toLowerCase()))
  const sparks = notes.filter(n => n.type === 'spark')
  const fromNotes: Suggestion[] = []
  const peaks: Suggestion[] = []
  const fresh: Suggestion[] = []

  function add(group: Suggestion[], options: Idea[], context: string) {
    const pick = options.find(([title]) => !taken.has(title.toLowerCase()))
    if (!pick) return
    taken.add(pick[0].toLowerCase())
    group.push(suggestion(pick, context))
  }

  for (const note of sparks) {
    const text = short(note.content).replace(/[.!?]+$/, '')
    const options = ideasFor(note.content)
    const linked = slopes.find(s => s.id === note.slopeId)
    if (options.length) add(fromNotes, options, 'From “' + text + '”.')
    else if (text) {
      const topic = text.replace(/^(?:i (?:want|would like) to |learn (?:how to )?|try |practice )+/i, '')
      if (topic) add(fromNotes, [[topic[0].toUpperCase() + topic.slice(1), 'green', quick,
        'Start with a short session and a single goal.']], 'From your Lodge.')
    } else if (linked) add(fromNotes, ideasFor(linked.title), 'From your ' + linked.title + ' Spark.')
  }

  const active = slopes.filter(s => s.status === 'active' || s.status === 'completed')
  for (const slope of active) {
    const options = ideasFor(slope.title)
    add(peaks, options.length ? options : [[slope.title.slice(0, 70) + ' · Next Steps', 'blue', deep,
      'Try a small independent project using the techniques you practiced.']], 'After ' + slope.title + '.')
  }
  const rotate = <T,>(items: T[], offset: number) => {
    if (!items.length) return items
    const start = offset % items.length
    return [...items.slice(start), ...items.slice(0, start)]
  }
  // Include additional progressions when only a single interest has been charted.
  for (const slope of active) {
    if (peaks.length >= 3) break
    add(peaks, ideasFor(slope.title), 'After ' + slope.title + '.')
  }
  const contexts = [...active.map(s => s.title), ...sparks.map(n => short(n.content))]
  for (const title of rotate(contexts, rotation)) {
    if (fresh.length >= 3) break
    add(fresh, rotate(ideasFor(title), rotation), 'Inspired by “' + title + '”.')
  }
  for (const [, options] of rotate(interests, rotation)) {
    if (fresh.length >= 3) break
    add(fresh, rotate(options, rotation), 'Try something new.')
  }
  return { peaks, fromNotes, fresh }
}
