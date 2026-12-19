# Lup

Lup brings a daily schedule, three priorities, habits, wellness tracking, reading and a journal into one dashboard. It runs in a browser without an account.

![Lup daily dashboard with sample tasks and trackers](docs/Today.png)

## Try it locally

Use Node.js 22.12 or newer and npm.

```sh
git clone https://github.com/almostalok/lup.git
cd lup
npm ci
npm run dev
```

Open the local address printed by Vite. The first visit loads sample entries for the current day. Choose **Me → Start fresh** before entering your own plans. Confirming this action clears the examples and any edits made so far.

## Plan your day

Enter one thought per line under **Clear your head**, then click **Sort it** or press Ctrl/⌘ + Enter. The parser recognizes English time and weekday patterns.

| Thought | Where it goes |
| --- | --- |
| `Lunch with Sam 1pm` | The selected day at 1 pm |
| `Dentist tue 4pm` | Next Tuesday at 4 pm |
| `Gym every mon wed fri 7am` | A repeating habit on the schedule three days a week |
| `Read every day` | A daily habit |
| `Buy flowers` | The ongoing list |

- **Today** shows time elapsed, the next task, and daily progress. Click a task name to edit its details. A scheduled habit can be checked off in either panel.
- **Week** lets you add plans to any day and open that day's dashboard. Click Today to return to the current date.
- **Year** opens next year's plan. Change the year with the arrows, set an intention, rate eight areas of life and add goals. The day grid shows the year leading up to the plan.
- **Notes** searches notes and daily reflections. Click a reflection to revisit that date.
- **Me** controls your name, book, and daily targets. The palette button changes the accent color.

![Annual planning screen with the life wheel and ratings](docs/2027.png)

## Data and privacy

Lup stores your entries in local storage for the current browser and site address. There is no server sync. Changing the address or port creates a separate storage space. Clearing browser data removes your planner. **Me → Export planner as JSON** downloads a snapshot for your records.

Optional dictation uses the browser's speech recognition service, which may process audio remotely. Availability depends on the browser and microphone permissions. The Claude planning button prepares a prompt for you to review and paste yourself.

## Development

Lup uses React, TypeScript, Vite, Lucide and locally bundled fonts. Run `npm run build` to type-check and emit the static site in `dist/`. Use `npm run preview` to inspect the production build.

```sh
npx playwright install chromium
npm test
```

To test with an existing Microsoft Edge installation in PowerShell, run `$env:LUP_BROWSER = 'msedge'` before `npm test`. The suite covers scheduling, recurring habits, tracker changes, browser persistence, annual planning, journals, a clean start and responsive layouts.
