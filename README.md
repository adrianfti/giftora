# 🎁 Giftora

**An AI gift idea generator.** Describe the person, the occasion, your budget and where you live, and Giftora suggests thoughtful, specific gifts, with tips on how to get each one in time.

![Giftora screenshot](screenshot.png)

**Live demo:** https://giftora-pied.vercel.app/

---

## ✨ Features

- **Personal suggestions:** 3–5 gift ideas, each with a rough price and a short reason it suits the person
- **Stays on budget:** leaves out ideas that cost more than you said you can spend
- **Practical tips:** mention a deadline or your city and each gift gets a "How to get it" section
- **Follow-up questions:** ends with questions that help you refine the results
- **Animated, gift-wrapped UI:** a gift box that opens on hover and shakes while loading, falling confetti, and results that slide in one section at a time
- **Accessible:** respects the "reduce motion" setting, works with the keyboard, and has a responsive layout

## 🛠️ Built with

| Part     | Tools                                  |
| -------- | -------------------------------------- |
| Frontend | HTML, CSS, JavaScript, Vite            |
| Backend  | Node.js, Express                       |
| AI       | OpenAI API (any OpenAI-compatible API) |
| Safety   | express-rate-limit, DOMPurify, marked  |

## 🔒 Security and cost protection

The API key stays on the server and never reaches the browser. Because the app is public, the server limits how much each visitor and the whole site can use:

| Protection        | Default              | What it does                                         |
| ----------------- | -------------------- | ---------------------------------------------------- |
| Per-visitor limit | 5 requests per hour  | Stops one person from using up the budget            |
| Daily site cap    | 100 requests per day | Limits total spending, even across many IP addresses |
| Input length      | 600 characters       | Prevents very long, expensive prompts                |
| Answer length     | 2000 tokens          | Keeps each response cheap                            |
| On-topic prompt   | —                    | Refuses requests that aren't about gifts             |
| Safe rendering    | —                    | AI output is sanitized with DOMPurify before display |

Every request starts a fresh conversation, so no visitor's input is shared with another.

## 🚀 Getting started

### Requirements

- Node.js 20 or newer
- An API key from OpenAI or another OpenAI-compatible provider

### Install and run

```bash
git clone https://github.com/YOUR-USERNAME/giftora.git
cd giftora
npm install
cp .env.example .env    # then add your API key to .env
npm start
```

Open **http://localhost:5173**. `npm start` runs the Vite frontend and the Express server (port 3001) together.

### Environment variables

| Variable                   | Required | Description                                              |
| -------------------------- | -------- | -------------------------------------------------------- |
| `AI_KEY`                   | ✅       | Your API key                                             |
| `AI_URL`                   | ✅       | API base URL, e.g. `https://api.openai.com/v1`           |
| `AI_MODEL`                 | ✅       | Model name                                               |
| `MAX_INPUT_CHARS`          |          | Longest prompt allowed (default `600`)                   |
| `MAX_OUTPUT_TOKENS`        |          | Longest answer allowed (default `2000`)                  |
| `REQUESTS_PER_IP_PER_HOUR` |          | Per-visitor limit (default `5`)                          |
| `DAILY_REQUEST_CAP`        |          | Whole-site daily limit (default `100`)                   |
| `TRUST_PROXY`              |          | Set to `1` when hosted behind a proxy (Render, Railway…) |

> ⚠️ Never commit your `.env` file. It is already listed in `.gitignore`.

## 🌍 Deploying

1. Build the frontend: `npm run build`
2. Start the server with `NODE_ENV=production node server.js`. It serves the API and the built site from `dist/`.
3. Add your environment variables in your host's settings (and `TRUST_PROXY=1` on most hosts).
4. Set a monthly spending limit in your AI provider's dashboard as a final safety net.

## 📁 Project structure

```
giftora/
├── index.html        # Page layout
├── style.css         # Styling and animations
├── index.js          # Frontend: sends the request and shows the results
├── utils.js          # Helpers (environment check, loading state)
├── server.js         # Express API, AI call and rate limits
├── vite.config.js    # Dev server and /api proxy
└── .env.example      # Template for your environment variables
```

## 💡 Example prompt

> My friend who loves hip-hop has a birthday in 3 days. Budget $40–60. I live in Manchester.

## 📄 License

ISC
