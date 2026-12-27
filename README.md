# <img src="public/icon-192.png" width="40" height="40" alt=""> SkiLearn

Turn a YouTube tutorial into a practice routine. Loop the part you’re working on, save a note at the exact second, and pick up at your next checkpoint when you come back.

**[Open SkiLearn](https://skilearn.pages.dev/)** · [Try a lesson](#try-a-lesson) · [Transfer your progress](#transfer-your-progress) · [Run locally](#run-locally)

**Version 0.9.0** · No sign-up or API key is needed to try it. SkiLearn starts in Demo Mode and saves your work in this browser.

[![SkiLearn in the Alto Sunset theme showing progress on the cube, Blender, and origami lessons](docs/slopes.png)](https://skilearn.pages.dev/)

## Try a lesson

On your first visit, a short tour introduces slopes, lets you try a practice loop, and shows where to find saved notes. Choose **Skip tour** to start immediately. Open **Basecamp → Replay tour** any time to see it again.

1. Open **Slopes** and select **Solve a 3x3 Rubik’s Cube**. A *slope* is a skill you’re learning.
2. Select **Finish the middle layer** in the checkpoint trail. Press **Play**, then **A–B** to repeat that step. Slow the video down or use **Edit times** to fine-tune the loop.
3. Tap the notebook icon to save a tip at the current second. Later, open **Lodge** and select the timestamp to return to that moment.
4. Choose **Mark Complete** when you’re ready. Your progress is saved automatically.

To practice your own skill, select **Chart New Slope**, give it a name, pick a difficulty, and paste a YouTube link. Leave the link blank for **Topic Mode**, where you can start from a goal, notes, or a transcript.

> **Demo Mode uses sample instructions and estimated timings.** It doesn’t watch your video. Edit the checkpoints yourself or enable [optional Gemini coaching](#optional-gemini-coaching) for video analysis.

## Find your way around

| Tab | What you can do |
| --- | --- |
| **Slopes** | Track skills, add multiple videos, and practice individual checkpoints. Green circles mark beginner skills, blue squares mark intermediate skills, and black diamonds mark mastery. |
| **Lodge** | Search timestamp notes and ideas called *Sparks*. Use **+** anywhere to capture an idea, then **Turn into Slope** when you want to try it. |
| **Discover** | Find ideas based on your skills and Sparks. Pick a short weekend project, a craft, or a longer challenge. |
| **Basecamp** | Change the sky theme, configure coaching, and export or restore your library. |

### Long tutorials and returning to practice

Videos longer than 45 minutes are divided into 30-minute sections called *runs*. Choose **Chart Next Run** to work through the course in stages. If the creator included chapters, use **Paste YouTube Chapters** and enter one timestamp and title per line.

After 21 days away from a skill, **Warm-Up & Resume** reviews completed steps and jumps to the next one. **Save for Next Season** pauses the skill. You can recover paused and retired skills from **Next Season / Retired**. The calendar button downloads a one-time `.ics` reminder for three weeks from now. Import it into your calendar to activate it.

### Keyboard shortcuts

| Key | Action |
| --- | --- |
| `Space` | Play or pause |
| `L` | Toggle the A–B loop |
| `[` / `]` | Move the whole loop five seconds earlier or later within the current run |
| `N` | Start a note at the current timestamp |

Shortcuts work when the video is ready and you’re outside a text field or dialog. If YouTube has keyboard focus, click the surrounding SkiLearn page first.

## Transfer your progress

**Your library is local to this browser and site address.** It lives in IndexedDB. A different device, browser, or address starts with its own library. Clearing site data or closing a private browsing session can remove your work.

1. On the original device, go to **Basecamp → Local storage → Export Backup**. Keep the downloaded `skilearn-backup-YYYY-MM-DD.json` file private. It contains your notes, links, checkpoints, progress, and preferences in plain text. The Gemini API key is excluded.
2. On the new device, open [SkiLearn](https://skilearn.pages.dev/), choose **Restore Backup**, select the file, and check the preview.
3. Choose **Merge** to add missing items and keep newer progress and local settings. Choose **Replace All** to overwrite the library and preferences with the backup. Both options keep any key already saved on the receiving device.

The backup reminder turns amber after 14 days. Export a copy before using **Danger Zone → Reset to Demo Data**, which clears your library, settings, and local API key.

## Install and use offline

Open [SkiLearn](https://skilearn.pages.dev/) online once and let it finish loading. On iPhone or iPad, use **Share → Add to Home Screen** in Safari. On Android, choose **Install app** or **Add to Home screen** from your browser menu.

Saved lessons, cached checkpoints, and Lodge notes are available offline. YouTube playback and live Gemini requests require an internet connection. If a video is private or blocks embedding, try a public tutorial or use **Paste Notes** or **Topic Mode**.

## Optional Gemini coaching

In **Basecamp → AI Coach Engine**, turn off Demo Mode, enter your own [Gemini API key](https://aistudio.google.com/apikey), and select a model available to your account that supports the Interactions API and your chosen input. Select **Test Connection**, then **Save settings**. With a blank key, SkiLearn uses Demo Mode.

- Use **I’m Stuck (AI Coach)** for help with the current step. **Re-chart Run** asks for confirmation before replacing existing checkpoints.
- Your key stays in this browser’s storage and is used for direct requests to Google. Use a trusted device. Clear the key field and save to remove it.
- Live requests can include the tutorial URL, pasted notes, checkpoint details, or recent chat. **AI Refresh** in Discover can send slope titles and short excerpts from Sparks. Avoid entering sensitive information.
- YouTube embeds connect to YouTube. Gemini has its own [usage limits and pricing](https://ai.google.dev/gemini-api/docs/pricing). Check your project’s plan before enabling live features.

## Run locally

SkiLearn is a static React and TypeScript app built with Vite and Tailwind CSS. You’ll need Node.js 22.12+ and npm. No backend or environment file is required.

```sh
git clone https://github.com/Makcieh/SkiLearn.git
cd SkiLearn
npm ci
npm run dev
```

Open [the development app](http://127.0.0.1:5175/). On Windows, use `npm.cmd` if PowerShell blocks `npm`.

### Build and test

```sh
npm run build
npm run test:browser
npm run preview -- --host 127.0.0.1 --port 4173
```

The [production preview](http://127.0.0.1:4173/) includes the offline service worker. The development server and preview use separate storage. Transfer progress between them using a backup.

Playwright uses Edge on Windows and Chromium elsewhere. Run `npx playwright install chromium` if needed. The tests use isolated profiles, simulated Gemini responses, and a controlled video player. Set `SKILEARN_LIVE=1` to include the network-dependent YouTube checks.

### Deploy to Cloudflare Pages

The hosted app uses [Cloudflare Pages Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/). A Git push updates the repository. To publish a release, build and upload `dist` separately.

```sh
npm run build
npx wrangler pages deploy dist --project-name skilearn --branch main
```

This command targets the existing SkiLearn project and requires access to its Cloudflare account. For a fork, create your own Pages project and substitute its name. Publish only `dist`. Keep personal API keys and backup files out of the build.
