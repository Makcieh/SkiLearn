import type { Checkpoint, Library, RunChunk, Slope } from '../types/skilearn'
import { localId, makeVideo } from '../slopes'

export function demoLibrary(): Library {
  const now = Date.now()
  const ago = (days: number) => new Date(now - days * 86400000).toISOString()

  function gate(title: string, startSec: number, endSec: number, instructions: string,
    keyMoves: string, gateCheckDrill: string, completedAt?: string): Checkpoint {
    return {
      id: localId(), title, startSec, endSec, instructions, keyMoves,
      gateCheckDrill, completed: !!completedAt, completedAt,
    }
  }

  function example(id: string, title: string, tier: Slope['tier'], youtubeId: string,
    durationSec: number, old: number, checkpoints: Checkpoint[], runCount = 1): Slope {
    // The demo timeline is illustrative. Keep the final four minutes in Run 20.
    const runs: RunChunk[] = Array.from({ length: runCount }, (_, i) => ({
      id: id + '-run-' + i, label: 'Run ' + (i + 1), startSec: i * 1800,
      endSec: i === runCount - 1 ? durationSec : (i + 1) * 1800,
      isAnalyzed: i === 0, checkpoints: i === 0 ? checkpoints : [],
    }))
    return {
      id, title, tier, status: 'active', createdAt: ago(old + 2), lastPracticedAt: ago(old),
      activeVideoIndex: 0,
      videos: [{ ...makeVideo(title, youtubeId), durationSec, runs, isMarathon: runCount > 1 }],
    }
  }

  const cube = example('cube', 'Solve a 3x3 Rubik’s Cube', 'green', '7Ron6MN45LY', 760, 0, [
    {
      ...gate('Build the white cross', 0, 134,
        '1. Place four white edges around the yellow center.\n2. Rotate the top layer until one edge matches its side center.\n3. Turn that side twice and repeat for the other edges.',
        'Match, then turn 180°', 'Check all four side colors before moving on.', ago(1)),
      whatHappens: 'The four white edge pieces form a daisy around the yellow center. Each petal moves to the white face with a half turn.',
      whyItMatters: 'A white cross can look finished from above while its edges sit on the wrong sides. Matching the second color first puts each edge between its two centers.',
    },
    gate('Seat the white corners', 134, 310,
      'Hold white on the bottom. Find a white corner and position it above the slot between its other two colors. Repeat the right-hand move until it drops into place.',
      'R U R′ U′', 'Rebuild one corner without disturbing the cross.', ago(0)),
    gate('Finish the middle layer', 310, 514,
      'Choose a top edge without yellow. Line up the front color with its center. For a right insertion, move the edge left and bring it back using the two triggers.',
      'U R U′ R′ U′ F′ U F', 'Turn the cube and check that the bottom two rows match each center.'),
    gate('Solve the yellow layer', 514, 760,
      'Form a yellow cross with the line held horizontally. Follow the edge and corner swaps in the tutorial, then orient the last corners without rotating the whole cube.',
      'F R U R′ U′ F′', 'Check each face, then try the last layer again from memory.'),
  ])
  const blender = example('blender', 'Blender 3D Full Course', 'blue', 'mHnoznNqlis', 36240, 2, [
    gate('Navigate the viewport', 0, 480, 'Orbit the cube with the middle mouse button. Hold Shift to pan and scroll to zoom.', 'Orbit · Pan · Zoom', 'Frame the cube from three angles.'),
    gate('Transform your first object', 480, 1150, 'Select the cube. Move, rotate and scale it. Use X, Y or Z to constrain a change.', 'G · R · S', 'Move the cube two units up.'),
    gate('Save your first scene', 1150, 1800, 'Add a plane under the cube and save the scene as a new project.', 'Shift + A', 'Reopen your file and find both objects.'),
  ], 20)
  const crane = example('crane', 'Origami Crane', 'green', 'Ux1ECrNDZl4', 545, 22, [
    gate('Make the guide creases', 0, 84, 'Fold a square diagonally both ways. Flip over and fold in half both ways.', 'Fold and unfold', 'Check the creases meet in the center.', ago(23)),
    gate('Collapse the square base', 84, 198, 'Bring opposite corners together and flatten the layers into a diamond.', 'Squash fold', 'Count two flaps on each side.', ago(22)),
    gate('Shape the wings', 198, 390, 'Crease the outer edges to the center. Lift the top flap and flatten along the creases. Repeat on the back.', 'Petal fold', 'Match the tips of the wings.'),
    gate('Finish the neck and tail', 390, 545, 'Reverse fold each narrow tip upward. Fold the beak down and gently spread the wings.', 'Inside reverse fold', 'Balance the crane on a flat surface.'),
  ])
  return {
    goals: [],
    slopes: [cube, blender, crane],
    notes: [
      { id: 'corner', type: 'timestamp', content: 'Keep white on the bottom for the corner moves.', slopeId: cube.id, videoId: cube.videos[0].id, timestampSec: 134, createdAt: ago(0) },
      { id: 'coffee', type: 'spark', content: 'Try pouring a little heart in my morning latte.', createdAt: ago(2) },
      { id: 'cabin', type: 'spark', content: 'Model a tiny snow-covered cabin in Blender.', slopeId: blender.id, createdAt: ago(3) },
    ],
    settings: { skyTheme: 'auto', geminiApiKey: '', geminiModel: 'gemini-3.8-flash', demoMode: true, inactivityDays: 21 },
  }
}
