import type { Checkpoint } from '../types/skilearn'
import { duration } from '../slopes'

type Lesson = [string, string, string, string]

function lessons(skill: string, start: number): Lesson[] {
  if (/speedcubing f2l/i.test(skill)) return [
    ['Set up one slot', 'Hold a solved cube with white down and green in front. Turn the right face up, turn the top once clockwise, then bring the right face back.', 'R U R′', 'Check that the white cross is still intact.'],
    ['Find the matching pieces', 'Look in the top layer for a corner with white, green and the right face color. Find the edge with the same two side colors.', 'Match the side colors', 'Trace the two pieces back to the empty front-right slot.'],
    ['Insert the pair', 'Keep the same grip. Turn the right face up, undo the top turn and bring the right face down. Watch the pair slide back into its slot.', 'R U′ R′', 'Check the green face and right face for matching two-piece columns.'],
    ['Repeat from another side', 'Turn the whole cube so a different side faces you. Repeat the setup and insertion with this new front color.', 'Cross stays down', 'Can you identify the pair before you insert it?'],
  ]
  if (/origami fox/i.test(skill)) return [
    ['Start with a triangle', 'Place a square colored side down. Fold one corner to the opposite corner. Rotate the triangle until its longest edge is at the top.', 'Match the tips', 'Check that the bottom point sits midway between the top corners.'],
    ['Mark the middle', 'Bring the left corner to the right corner, crease the center, then unfold just that last fold.', 'Fold · Open', 'Find the vertical line from the top edge to the bottom point.'],
    ['Raise two ears', 'Fold the two outer corners upward on diagonal creases. Aim both tips above the long edge, leaving space between the ears.', 'Mirror the angles', 'Lay the fox flat and compare the heights of the two ears.'],
    ['Finish the face', 'Turn the paper over. Add two eyes below the ears and a small dark nose at the bottom tip.', 'Eyes · Nose', 'Try a second fox with a different tilt to its ears.'],
  ]
  if (/blender lighting/i.test(skill)) return [
    ['Prepare the subject', 'Start with the default cube. Add a plane below it and switch to rendered shading to see the shadows.', 'Shift + A · Mesh · Plane', 'Orbit until two sides of the cube are visible.'],
    ['Place a key light', 'Move the default light above the cube and to one side. Watch where the shadow falls on the plane.', 'G to move', 'Look for one bright face and one darker face.'],
    ['Soften the shadow', 'Duplicate the light and move the copy to the opposite side. Reduce its power until the dark face has some detail.', 'Shift + D · Light properties', 'Toggle the copy off and on to check its effect.'],
    ['Separate the silhouette', 'Place another light behind the subject. Raise it until a slim highlight separates the cube from its background.', 'Backlight', 'Save two renders with different backlight intensities and compare the edges.'],
  ]
  if (/blender|3d model|low-poly landscapes/i.test(skill)) {
    if (start >= 1800) return [
      ['Block out the silhouette', 'Start with a cube in front view. Scale the width and height to match the largest shape in the reference.', 'S then X or Z', 'Zoom out. Can you recognize the silhouette?'],
      ['Add a supporting loop', 'Enter Edit Mode. Hover over an edge, preview a loop cut and place it close to the top face.', 'Tab · Ctrl + R', 'Orbit the mesh and follow the loop all the way around.'],
      ['Soften the edges', 'Select one outer edge and drag a short bevel. Scroll once to add a segment and confirm.', 'Ctrl + B', 'Check the corner from two angles for overlapping faces.'],
      ['Inspect the mesh', 'Return to Object Mode. Use solid shading and orbit the object slowly to spot dents.', 'Tab · Z', 'Recreate one corner on a fresh cube without the reference.'],
    ]
    return [
      ['Find your bearings', 'Select the default cube and orbit around it with the middle mouse button.', 'Orbit · Pan · Zoom', 'Center the top face in the viewport.'],
      ['Place a second object', 'Duplicate the cube and constrain its movement along one axis.', 'Shift + D · X', 'Leave a small gap between the cubes.'],
      ['Change the proportions', 'Select the duplicate and scale only its height to make a plinth.', 'S · Z', 'Check the side view for a level surface.'],
      ['Frame the scene', 'Position both objects near the center of the view. Save a copy of the scene.', 'Frame selected', 'Can you find and reopen the saved file?'],
    ]
  }
  if (/latte|coffee art|espresso art/i.test(skill)) return [
    ['Set the canvas', 'Tilt the cup slightly and start with a steady, thin stream into the center.', 'Tilt · Center', 'Aim for an even base color.'],
    ['Bring the spout close', 'Lower the pitcher toward the surface as the cup fills. Keep the stream centered.', 'Low and steady', 'Make one pale dot without shifting the cup.'],
    ['Grow a circle', 'Widen the stream slightly and level the cup as the white circle expands.', 'Level slowly', 'Try to keep both sides even.'],
    ['Draw the heart', 'Lift the spout to thin the stream and draw one line through the circle.', 'Lift · Pull through', 'Compare your two lobes and choose one adjustment.'],
  ]
  if (/watercolou?r|painting|sketch|drawing/i.test(skill)) return [
    ['Find the big shapes', 'Pick one simple subject. Trace its outline in the air and reduce it to three shapes.', 'Circle · Box · Triangle', 'Name the three shapes before you draw.'],
    ['Block in proportions', 'Mark the top, bottom and widest points. Connect them loosely with light strokes.', 'Height before detail', 'Compare the height to the width at arm’s length.'],
    ['Separate light and shade', 'Choose a single light source and fill only the areas facing away from it.', 'Two values', 'Squint and check that you can still see the silhouette.'],
    ['Add a focal detail', 'Choose one small area to sharpen. Keep the other edges loose.', 'One sharp edge', 'Step back and check where your eye lands first.'],
  ]
  return [
    ['Pick a small target', `Choose one result you can demonstrate in ${skill}. Write down a visible sign that tells you when it worked.`, 'One visible goal', 'Describe success in one sentence.'],
    ['Isolate the first move', 'Study a short example. Pause after the first change and describe exactly what changed before trying it.', 'Watch · Pause · Describe', 'Repeat that first change twice with the example nearby.'],
    ['Connect two steps', 'Rehearse the first action slowly. Add the next action once you can predict the result of the first.', 'Slow, then smooth', 'Stop at the transition and explain what comes next.'],
    ['Try without prompts', `Hide the example and repeat the short ${skill} sequence. Compare your result against the target you chose.`, 'Recall · Compare · Adjust', 'Name one difference and repeat just that part.'],
  ]
}

export function demoSteps(skill: string, start: number, notes = '') {
  const cues = notes.split(/\n+|[.!?]+\s+/).map(s => s.trim()).filter(Boolean)
  return lessons(skill, start).map(([title, instructions, keyMoves, gateCheckDrill], i) => {
    if (cues[i]) {
      const cue = cues[i].slice(0, 240)
      title = cue.slice(0, 62)
      instructions = `From your notes, focus on “${cue}”. Describe the expected result, then rehearse this step in isolation.`
      keyMoves = 'Read · Rehearse · Check'
      gateCheckDrill = 'Explain this line from memory in your own words.'
    }
    return { title, instructions, keyMoves, gateCheckDrill }
  })
}

export function demoAnswer(gate: Checkpoint, time: number | undefined, question: string, previous?: string) {
  const cue = gate.keyMoves ?? gate.title
  const repeat = time === undefined ? 'Read the step once more.' : `Replay from ${duration(gate.startSec)} at 0.75×.`
  const intro = previous ? `Following up on “${previous.slice(0, 58)}”, try a smaller check. ` : ''
  if (/drill|practice|minute/i.test(question)) return intro + `For “${gate.title}”, spend 30 seconds reviewing “${cue}”. Then spend 60 seconds on two slow attempts. Use the final 30 seconds to check your result. ${gate.gateCheckDrill ?? 'Compare the two attempts.'}`
  if (/wrong|trouble|mistake|fail|still|stuck|doesn.t/i.test(question)) return intro + `Pause before “${gate.title}”. ${repeat} Compare your starting position with the example. Watch for the first difference during “${cue}” and change just that one thing. ${gate.gateCheckDrill ?? ''}`
  return intro + `1. ${repeat}\n2. Focus on “${cue}”. ${gate.instructions.split(/(?<=[.!?])\s/)[0]}\n3. Stop and check before adding anything else. ${gate.gateCheckDrill ?? 'Describe what changed.'}`
}
