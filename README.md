# <img src="public/icon-192.png" width="40" height="40" alt=""> SkiLearn

Set a personal goal, break it into a checklist and see what you’ve achieved. If you’re learning a skill, add an optional YouTube tutorial and save practice notes alongside your goals.

**[Open SkiLearn](https://skilearn.maxxfrio123.workers.dev/)** · [Set a goal](#set-a-goal) · [Try a lesson](#try-a-lesson) · [Transfer your progress](#transfer-your-progress) · [Run locally](#run-locally)

**Version 0.9.2** · No sign-up or API key is needed to try it. SkiLearn starts in Demo Mode and saves your work in this browser.

[![SkiLearn showing a portfolio goal, its checklist and recent achievements](docs/goals.png)](https://skilearn.maxxfrio123.workers.dev/goals)

## Set a goal

1. Open **Goals** and enter something you want to achieve, or choose a starter template. On a phone, tap **Browse templates**. Customize the title and steps before saving.
2. Press **Enter** or **Add another step** to build your checklist. You can also paste a list with one step per line. Pick a target date if you like and choose **Create goal**.
3. Check off each step as you go. The first unfinished step is marked **Next**. Use the chevron to collapse the checklist while keeping that step visible. Completing the last step completes the goal. For a goal with no steps, use **Mark goal achieved**. Uncheck a step or add another to reopen a goal.
4. Select **Achievements** to search your dated record of finished goals, steps, slopes and practice checkpoints. Use the **Goals**, **Steps** or **Practice** filters to narrow the list. The seven-day view highlights days with at least one achievement. Prechecked sample steps are excluded. The list reflects current progress, so undoing or deleting work removes its entries.

Use **New goal** for another goal. With multiple goals you can filter by **In progress** or **Achieved**. **Edit** lets you rename a goal, change the date, edit or remove steps and delete a goal after confirmation. Goals work offline and stay in this browser until you transfer them with a Basecamp backup.

### Choose a goal cover

Tap the **Cover** picture next to your goal title. Choose one of 12 illustrations, select **Choose a photo**, or pick **No cover**. Tap **Apply cover**, then **Create goal** or **Save changes**. For an existing goal, tapping its picture lets you change the cover directly. If you removed it, use **Edit** to add one again.

Photos can be JPG, PNG or WebP up to 12 MB. SkiLearn saves a small, center-cropped JPEG locally and includes it in your backup. The original file stays on your device. A completed goal also shows its cover in Achievements.

## What's new in 0.9.2

- **Built-in AI coach.** Open **Basecamp → Connect built-in coach** to test the hosted connection and enable it. You can also use a personal key or stay in Demo Mode.
- **Shuffle the sky.** Choose **Shuffle** from Basecamp or the sky menu for a random view on launch and a different view every 15 minutes. **Automatic** still follows local time. Choose one of the four skies for a fixed scene.
- **Personalize your slope cards.** Open **Cover art** when creating a slope. Auto picks an illustration from your skill title. Choose a specific design or paste a valid YouTube link to unlock **YouTube**. On My Slopes, the picture button on each card lets you change it later. The thumbnail follows the selected video and falls back to a local illustration when unavailable. Previewing or displaying a thumbnail contacts YouTube’s image server. Cover and sky choices are included in backups.

## Try a lesson

On your first visit, a short tour introduces goals, checklists and achievements. Choose **Skip tour** to start immediately. Open **Basecamp → Replay tour** any time to see it again.

1. Open **Slopes** and select **Solve a 3x3 Rubik’s Cube**. A *slope* is a skill you’re learning.
2. Select **Finish the middle layer** in the checkpoint trail. Press **Play**, then **A–B** to repeat that step. Slow the video down or use **Edit times** to fine-tune the loop.
3. Tap the notebook icon to save a tip at the current second. Later, open **Lodge** and select the timestamp to return to that moment.
4. Choose **Mark Complete** when you’re ready. Your progress is saved automatically.

To practice your own skill, select **Chart New Slope**, give it a name, paste a YouTube link, and leave difficulty on **Auto** or pick your own level. Leave the link blank for **Topic Mode**, where you can start from a goal, notes, or a transcript.

### Analyze a tutorial without chapters

Enable [Gemini coaching](#optional-gemini-coaching) before adding a public YouTube video. Once the player reports its duration, SkiLearn asks Gemini to inspect the frames and audio, find when the lesson changes, and explain each segment. Chapters and captions are optional. Each checkpoint explains what happens, why it matters, how to try it, and how to check your work. Review the suggested times and adjust them with **Edit times**.

- **No key yet?** Select **Set up Gemini** inside the trail, choose **Connect built-in coach**, then select **Analyze video**. You can also choose **Chart checkpoint** to work by hand. Demo Mode keeps the built-in examples and separate topic plans available. It leaves your video trail empty.
- **Already have a sample trail from 0.9.0?** Enable Gemini and choose **Upgrade sample trail**. Confirm **Replace checkpoints** to replace the selected run’s steps, timing edits and completion marks when analysis succeeds. Export a backup first if you want a copy. Lodge notes stay in place.
- **Analysis failed?** Reopen the slope and choose **Analyze video** or **Retry analysis**. You can reuse the existing slope. Your saved trail remains available. **Paste Notes** can also build a separate, untimed topic plan from a transcript.

SkiLearn reads Gemini’s playback times (for example, **01:45** means 105 seconds) and checks them against the selected run. On an empty trail, if only some checkpoints have complete instructions and valid times, SkiLearn saves those and shows a notice. When replacing a saved trail, an incomplete or invalid response leaves your work intact.

Successful analysis is stored locally with the run. Reopening it uses that saved trail. **Re-chart Run** requests a new analysis after confirmation.

### Delete a slope

Use the trash icon on a card in **My Slopes** or **Delete slope** in the practice view. Confirm the title before deleting. This permanently removes that slope’s videos, checkpoints and progress from this browser. Linked Sparks move to the Lodge’s **Idea Inbox**. Timestamp notes stay searchable there and open the original video on YouTube at the saved second. Export a backup first if you might want the full slope again.

## Find your way around

| Tab | What you can do |
| --- | --- |
| **Goals** | Plan your next steps, check progress and look back at your achievements. |
| **Slopes** | Track skills, add multiple videos, and practice individual checkpoints. Green circles mark beginner skills, blue squares mark intermediate skills, and black diamonds mark mastery. |
| **Lodge** | Search timestamp notes and ideas called *Sparks*. Use **+** anywhere to capture an idea, then **Turn into Slope** when you want to try it. |
| **Discover** | Find ideas based on your skills and Sparks. Pick a short weekend project, a craft, or a longer challenge. |
| **Basecamp** | Change the sky theme, configure coaching, and export or restore your library. |

### How difficult is this video?

**Auto** asks Gemini to assess the skills a lesson assumes and the techniques it demonstrates in the same request that creates your checkpoints. Expand **Gemini rating** in the trail to see why the lesson is rated Beginner, Intermediate or Mastery. With no analysis yet, Auto shows **Unrated**.

Tap the difficulty badge next to a lesson title to change the level for that video. For older videos, choose **Rate this video** to get a recommendation without replacing checkpoints or progress. Select **Auto** to use that rating in the badge. Each run of a longer course gets its own assessment. In Auto, the slope card shows the highest rating among assessed runs of the active video.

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

**Moving from Pages to Workers?** Open the [original Pages site](https://skilearn.pages.dev/) in the browser where you practiced and export your library. Restore the file on the [Workers site](https://skilearn.maxxfrio123.workers.dev/). The two addresses have separate storage. Keep the original copy until you’ve checked your progress on the new site.

**Your library is local to this browser and site address.** It lives in IndexedDB. A different device, browser, or address starts with its own library. Clearing site data or closing a private browsing session can remove your work.

1. On the original device, go to **Basecamp → Local storage → Export Backup**. Keep the downloaded `skilearn-backup-YYYY-MM-DD.json` file private. It contains your goals, checklists, notes, links, checkpoints, progress, and preferences in plain text. The Gemini API key is excluded.
2. On the new device, open [SkiLearn](https://skilearn.maxxfrio123.workers.dev/), choose **Restore Backup**, select the file, and check the preview.
3. Choose **Merge** to add missing items and keep newer progress and local settings. Choose **Replace All** to overwrite the library and preferences with the backup. Both options keep any key already saved on the receiving device.

The backup reminder turns amber after 14 days. Export a copy before using **Danger Zone → Reset to Demo Data**, which clears your library, settings, and local API key.

## Install and use offline

Open [SkiLearn](https://skilearn.maxxfrio123.workers.dev/) online once and let it finish loading. On iPhone or iPad, use **Share → Add to Home Screen** in Safari. On Android, choose **Install app** or **Add to Home screen** from your browser menu.

Saved lessons, cached checkpoints, and Lodge notes are available offline. YouTube playback and live Gemini requests require an internet connection. If a video is private or blocks embedding, try a public tutorial or use **Paste Notes** or **Topic Mode**.

## Optional Gemini coaching

Choose your preferred mode in **Basecamp → AI Coach Engine**.

| Mode | How it works |
| --- | --- |
| Demo Mode | On by default. Try sample lessons and local tools. No Gemini requests are sent. |
| Built-in coach | **Connect built-in coach** checks Gemini 3.5 Flash-Lite with a short text request and saves the choice after success. Lesson requests pass through the SkiLearn Cloudflare Worker to Google. Everyone using this mode shares a quota. |
| Personal API key | Expand **Personal API key** and enter a [Gemini key](https://aistudio.google.com/apikey). Choose a model available to your project. Use **Test Connection** and **Save settings**. Requests go directly from your browser to Google. |

A successful connection test confirms text access. Video analysis also needs a supported public video and enough quota. If Gemini is temporarily unavailable or a request times out, wait a few minutes and retry. Your saved settings and existing trail stay in place. You can switch to **Use Demo Mode** at any time.

- Use **I’m Stuck (AI Coach)** for help with the current step. **Re-chart Run** asks for confirmation before replacing existing checkpoints.
- Your personal key stays in this browser’s storage and is used for direct requests to Google. Use a trusted device. Clear the key field and save to remove it.
- Live requests can include the tutorial URL, pasted notes, checkpoint details, or recent chat. **AI Refresh** in Discover can send slope titles and short excerpts from Sparks. Avoid entering sensitive information.
- YouTube embeds connect to YouTube. Gemini has its own [usage limits and pricing](https://ai.google.dev/gemini-api/docs/pricing). Check your project’s plan before enabling live features.

## Run locally

SkiLearn uses React, TypeScript, Vite and Tailwind CSS. You’ll need Node.js 22.12+ and npm. Demo Mode and personal keys work with Vite alone. The built-in coach requires the Cloudflare Worker.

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

### Deploy to Cloudflare Workers

The Worker serves [static assets](https://developers.cloudflare.com/workers/static-assets/) from `dist` and handles **POST /api/coach**. The offline service worker runs in the browser and caches only the app shell.

For a fork, set a unique Worker name and rate limit namespace in `wrangler.jsonc` before deploying. With an authenticated Cloudflare account, run the following commands and enter your server key at Wrangler’s private prompt.

```sh
npm run build
npx wrangler deploy
npx wrangler secret put GEMINI_API_KEY
```

You can also set **GEMINI_API_KEY** as an encrypted Worker secret in Cloudflare. Never commit keys or put them in Vite variables. For local Worker testing, use an ignored `.dev.vars` file and run `npx wrangler dev` after building.

The endpoint is public. It accepts fixed SkiLearn tasks, restricts media to YouTube, limits each clip to 45 minutes and applies [Cloudflare rate limits](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) per client and per location. These limits do not cap billing. Use a dedicated project and check its quota and billing settings before enabling a shared key. Without the secret the built-in coach is unavailable. Personal keys and Demo Mode remain usable.
