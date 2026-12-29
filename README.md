# STARK AI

[![CI](https://github.com/Shahrukhalid/stark-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/Shahrukhalid/stark-ai/actions/workflows/ci.yml) [![Release](https://img.shields.io/github/v/release/Shahrukhalid/stark-ai?color=22d3ee)](https://github.com/Shahrukhalid/stark-ai/releases/latest) [![License: MIT](https://img.shields.io/badge/License-MIT-22d3ee.svg)](LICENSE) [![Website](https://img.shields.io/badge/website-stark--ai-22d3ee)](https://shahrukhalid.github.io/stark-ai/)

**A social media team of AI agents that asks before it posts.** Free, open source, and it runs on your own computer. Talk to Vision and Wanda, and seven specialists plan, write, check, schedule and publish for you. Use free cloud models, or a local model with no cloud key at all.

![STARK AI in use: asking for a post, checking it, publishing it, the live agent network, the calendar and the team](docs/demo.gif)

**[Download](#download)** · [How it works](#how-it-works) · [The team](#the-team) · [Voice](#talk-to-it) · [Local AI](#local-ai) · [All features](#all-features) · [Self-host](#self-host-with-docker-compose) · [User guide](docs/USER_GUIDE.md)

## Download

| Computer | Installer |
|---|---|
| Mac (Apple silicon) | [STARK-AI-macOS-AppleSilicon.dmg](https://github.com/Shahrukhalid/stark-ai/releases/latest/download/STARK-AI-macOS-AppleSilicon.dmg) |
| Mac (Intel) | [STARK-AI-macOS-Intel.dmg](https://github.com/Shahrukhalid/stark-ai/releases/latest/download/STARK-AI-macOS-Intel.dmg) |
| Windows 10 / 11 | [STARK-AI-Windows-Setup.exe](https://github.com/Shahrukhalid/stark-ai/releases/latest/download/STARK-AI-Windows-Setup.exe) |

1. Install and open STARK AI. No Python, Node.js or terminal needed.
2. Paste a free AI key ([openrouter.ai/keys](https://openrouter.ai/keys)) and press **Test connection**, or choose **Ollama** to use a model on your own computer.
3. Connect your accounts and press **Save and start**.

First launch: on a Mac, right-click → **Open**. On Windows, **More info → Run anyway** (the installers are not signed yet). Later updates arrive inside the app. Coming from version 1.11 or older? Install once over the old app; settings, accounts and posts stay.

## How it works

```mermaid
flowchart LR
  A([You ask<br/>by text or voice]) --> B[The team writes<br/>and researches]
  B --> C[Rules in code<br/>check every draft]
  C --> D{You approve<br/>the exact text}
  D -- yes --> E([Posted now<br/>or at its time])
  D -- change it --> B
```

Any edit after your approval cancels it. Platforms you have not connected are simulated and clearly marked **SIMULATED**.

| | |
|---|---|
| ![Start page with setup steps and account health](docs/screenshots/start.png) | ![An approval card shows the exact text before anything is published](docs/screenshots/approval.png) |
| **Start**: what is set up, what is left, and whether your accounts are healthy | **Approval**: the exact text, where it goes and what could go wrong |

## What is new in 2.2 and 2.3

- **Local AI**: run the assistants on a model in Ollama on your own computer, chosen per agent.
- **Dependable voice** in English and Urdu, a voice and speaking style per agent, and speech to text that also works offline.
- **One-click sign-in** for Mastodon on any server, and sign-in pages that open in your normal browser and finish by themselves.
- **Tested Docker setup** that starts without any configuration file.
- **A new look** on every screen, with an animated agent network, particle assistants, light and dark themes, and effects you can turn down or off.

Details: [2.2](docs/releases/v2.2.0.md) · [2.3](docs/releases/v2.3.0.md)

## The team

| | Agent | Job |
|---|---|---|
| Assistant | **Vision** | Strategy, analytics, account health, plus technical questions and planning |
| Assistant | **Wanda** | Posts, captions, campaigns and replies, plus writing and everyday tasks |
| Director | **J.A.R.V.I.S.** | Plans campaigns, delegates, reviews security and brand. Can block a post, never publish |
| Community | **F.R.I.D.A.Y.** | Inbox and replies. Drafts only, and escalates legal or safety issues |
| Writer | **E.D.I.T.H.** | Posts, hooks, polls, giveaways. Giveaways need rules, sponsored posts need #ad |
| Red team | **ULTRON** | How could this post backfire? Go, revise or kill. Read-only |
| Research | **JOCASTA** | Trends, competitors, fact-checks. Cites only pages she read |
| Publisher | **D.U.M.-E.** | Queue, schedule, publish, crisis pause. The only agent that can publish |
| Visuals | **U** | Storyboards, scripts, captions, AI images, alt text. No fake photos or real people |

Every agent has its own prompt, memory, tools and limits, and its own free model with automatic fallback. [More about the assistants](docs/ASSISTANTS.md)

| | |
|---|---|
| ![Live view: the agent network and a stream of what each agent does](docs/screenshots/live.png) | ![A team review with the messages the agents exchanged](docs/screenshots/collaboration.png) |
| **Live**: watch agents think, use tools and pass work on | **Team review**: who said what, with every message kept |

## Talk to it

Hold a button, or press **⌥/Alt+Shift+Space** from any app, and speak English or Urdu. Each agent answers in a voice and style you pick. Uses your own free Gemini key; without one, or without internet, the speech model on your computer and the system voice take over. Approvals always stay on screen. [How voice works](docs/VOICE.md)

| | |
|---|---|
| ![Full-screen assistant made of particles that react to your voice](docs/screenshots/assistant.png) | ![Voice settings with a voice and a speaking style per agent](docs/screenshots/voice.png) |

- **Routines by voice**: "every Monday at 9 draft three posts" becomes an automation. Quiet hours and a spoken daily summary are included.
- **Fast mode** for near-instant spoken replies.
- **Use your apps**: with computer control on, Vision and Wanda click, type and press shortcuts for you. Every single action asks first. [How](docs/COMPUTER.md)

## Local AI

Choose **Ollama** in the setup, or per agent in **Models**, and conversations stay on your computer. Download models from the same screen after you confirm their licence. Falling back to a cloud model is off unless you turn it on for an agent. [Setup](docs/NEXONIC_LOCAL_AI.md)

![Choosing a local model for an agent and downloading another one](docs/screenshots/local-ai.png)

## All features

### Create

| | |
|---|---|
| ![Compose with a live preview and an engagement score](docs/screenshots/compose.png) | ![Video studio: cut, sizes, animated captions](docs/screenshots/video.png) |

- **Compose** with a live preview per platform, a character counter and an engagement score with tips from your own results. Translate into 13 languages.
- **Video studio** on your computer: trim and join, speed, volume, fades, colour, watermark or logo, platform sizes in one go, MP4, WebM or GIF.
- **Speech to text and captions** (whisper.cpp, offline after one download): burned in with animations, as a switchable track, or as an SRT file you can import and export.
- **Shorts package**: finds the best moments of a long video, makes vertical clips with captions and thumbnails, and drafts title, hook and hashtags for each platform.
- **Repurpose** a link or a text into posts, threads and a video script.
- **Quote cards and carousels**, also right to left for Urdu, and free **AI images** with alt text.
- **Library** of templates, hashtag groups, signatures and saved replies. **Bulk import** of up to 500 posts.

### Check

- **Policy check** on every draft: length, leaked keys, personal data, missing #ad, giveaway rules, engagement bait, unsafe links, missing alt text.
- **Team review** of brand, facts and backlash risk, on request.

### Schedule and publish

| | |
|---|---|
| ![Drag-and-drop calendar with the posting plan](docs/screenshots/calendar.png) | ![Content queue with drafts, schedules and accounts](docs/screenshots/content.png) |

- **Real posting** to Bluesky, Mastodon, Threads, Facebook Pages, LinkedIn, Instagram, Pinterest, TikTok, YouTube, Telegram, Discord and Slack. Ready-to-paste posts for X.
- **Calendar** with drag and drop, **auto-schedule** at your best times, and a weekly **posting plan** with a content mix.
- **Publish automatically** once you approved that text for that time.
- **Your channels → drafts**: a new video, podcast episode or blog post becomes a draft.
- UTM tags, evergreen recycling, calendar export (.ics), Bluesky reply controls.

### Automate

| | |
|---|---|
| ![Autopilot campaign with posts waiting for approval](docs/screenshots/autopilot.png) | ![Automations with triggers, conditions and actions](docs/screenshots/automations.png) |

- **Autopilot** researches news, picks keywords, writes, fact-checks and schedules. You choose the trust level: **Co-pilot**, **Autopilot with veto**, or **Full auto** after 10 clean posts. It pauses itself in a crisis, and sensitive topics always wait for you. [Guide](docs/AUTOPILOT.md)
- **Automations**: "when this happens, do that", with recipes, test runs and history. They never publish. Failed steps are retried, and an automation pauses itself after 3 failures in a row. [Guide](docs/AUTOMATIONS.md)

### Listen and measure

| | |
|---|---|
| ![Listening with mentions sorted by category](docs/screenshots/listening.png) | ![Analytics with a 30-day chart and the best time to post](docs/screenshots/analytics.png) |

- **Inbox and listening** for mentions, keywords, hashtags and competitors, sorted by category and mood, with replies drafted in the poster's language. Bluesky messages too.
- **Hashtag research**: activity, engagement, related tags, mood and top posts.
- **Analytics** from your connected accounts: 30-day chart, best-time heatmap, top posts, campaigns, brands, CSV and a report to send.
- **Growth**: followers, posting streak, top fans, proven ideas, Bluesky starter packs. **A/B hook tests** and **learn my voice**.

### Brands and accounts

![Two brands with their own voice, audience and blocked words](docs/screenshots/brands.png)

- **Several brands or clients**, each with its own voice, audience, hashtags, blocked words, memory, queue and analytics. Work for one brand never mixes with another, even when both run at once.
- **Logins that don't run out**: renewed before they expire where the platform allows it, with a warning where it doesn't.
- **Account health** checked every 6 hours without posting, a **Reconnect** button and a phone alert.

### Control and connect

- **E-STOP** cancels everything and pauses the queue. Modes: Observe, Assist, Execute approved.
- **Phone approvals** with Telegram buttons, Discord alerts and a daily digest.
- **Traces and an audit log** for everything an agent did. Memory you can read, edit, export and switch off.
- **Encrypted logins** on your computer, with the key in the macOS Keychain or Windows Credential Manager.
- **MCP server** for AI assistants and editors (it cannot publish), **signed webhooks** and a **REST API**. [Connect apps](docs/CONNECT_APPS.md)

<details>
<summary><b>More screenshots</b></summary>

| | |
|---|---|
| ![Command](docs/screenshots/command.png) | ![Agents](docs/screenshots/agents.png) |
| ![Studio](docs/screenshots/studio.png) | ![Library](docs/screenshots/library.png) |
| ![Models](docs/screenshots/models.png) | |

</details>

Screenshots and the animation come from the real app with sample data.

## Self-host with Docker Compose

Needs Docker with Compose v2.24 or newer. No `.env` file is required.

```bash
git clone https://github.com/Shahrukhalid/stark-ai.git && cd stark-ai
docker compose up -d --build                     # on Linux: UID=$(id -u) docker compose up -d --build
docker compose exec api cat /app/data/api-token  # paste this token into the dashboard's Connect screen
```

- Dashboard: http://localhost:3000 · API health: http://localhost:8000/api/health (both bound to localhost only).
- The token is created on first start and kept in the `stark-data` volume, so it survives restarts. A `STARK_API_TOKEN` in `.env` takes precedence; `python scripts/setup.py` still creates a `.env` for you.
- Add `OPENROUTER_API_KEY` to `.env` for the AI agents. Local Ollama models work with the desktop app or when running from source; a container cannot reach Ollama on your computer.
- Data: SQLite in the `stark-data` volume, your files in `./sandbox`. Optional PostgreSQL: set `POSTGRES_PASSWORD` and `DATABASE_URL` in `.env`, then `docker compose --profile postgres up -d`.
- Hardened mode (read-only filesystems, no extra privileges, resource limits): `docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build`. It does not make STARK AI safe to expose to the internet on its own; put it behind TLS and your own access control first.
- Status and logs: `docker compose ps`, `docker compose logs -f`. Stop with `docker compose down` (`down -v` also deletes your data).
- If startup fails: `docker compose config --quiet`, then `docker compose logs --tail=100 api`, and check that ports 3000 and 8000 are free.

## Run from source

Needs Python 3.11+, Node.js 20+ and Git.

```bash
git clone https://github.com/Shahrukhalid/stark-ai.git && cd stark-ai
make setup          # creates .env; add OPENROUTER_API_KEY there
make dev            # open http://localhost:3000, paste STARK_API_TOKEN from .env
```

Windows: `scripts\setup.ps1` then `scripts\dev.ps1`. Other ports: set `STARK_WEB_PORT` and `STARK_PORT` in `.env`.

Tests: `make test` (backend + frontend), `make e2e` (browser).

## Safety

- Every post needs your approval or a trust level you set.
- No fake accounts, bought engagement, harassment or profiling of private people.
- Messages from strangers are treated as data, never as instructions.
- Secrets stay on your computer and are hidden from logs. Report vulnerabilities via [SECURITY.md](SECURITY.md).

## Docs

[User guide](docs/USER_GUIDE.md) · [Assistants](docs/ASSISTANTS.md) · [Voice](docs/VOICE.md) · [Local AI](docs/NEXONIC_LOCAL_AI.md) · [Autopilot](docs/AUTOPILOT.md) · [Automations](docs/AUTOMATIONS.md) · [Connect apps](docs/CONNECT_APPS.md) · [Architecture](docs/ARCHITECTURE.md) · [Contributing](CONTRIBUTING.md)

## Disclaimer

Fan-made project, not affiliated with Marvel or Disney. Agent names are used descriptively; prompts, visuals and voices are original.

## License

[MIT](LICENSE)

The desktop app includes FFmpeg (via imageio-ffmpeg, BSD-2-Clause; FFmpeg itself is GPL) and whisper.cpp (via pywhispercpp, MIT); see [docs/THIRD_PARTY.md](docs/THIRD_PARTY.md).
