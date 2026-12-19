import "dotenv/config";
import express from "express";
import { rateLimit } from "express-rate-limit";
import OpenAI from "openai";
import { checkEnvironment } from "./utils.js";

checkEnvironment();

const MAX_INPUT_CHARS = Number(process.env.MAX_INPUT_CHARS) || 600;
const MAX_OUTPUT_TOKENS = Number(process.env.MAX_OUTPUT_TOKENS) || 2000;
const REQUESTS_PER_IP_PER_HOUR =
  Number(process.env.REQUESTS_PER_IP_PER_HOUR) || 5;
const DAILY_REQUEST_CAP = Number(process.env.DAILY_REQUEST_CAP) || 100;

const app = express();

// Without this, every visitor looks like the same IP to the rate limiter.
if (process.env.TRUST_PROXY) {
  app.set("trust proxy", Number(process.env.TRUST_PROXY));
}

app.use(express.json({ limit: "10kb" }));

const openai = new OpenAI({
  apiKey: process.env.AI_KEY,
  baseURL: process.env.AI_URL,
});

const systemMessage = {
  role: "system",
  content: `You are Giftora, a thoughtful gift idea generator.

Suggest 3-5 gift ideas that feel personal, specific and genuinely useful.
Avoid generic gifts (gift cards, mugs, candles) unless the user asks for them.

Output rules:
- Structured Markdown only. No introduction and no conclusion. Start with the first gift.
- Each gift is a "## " heading with the gift name and a rough price,
  e.g. "## Vinyl of a classic hip-hop album (~$35)".
- Under each heading, write 1-2 sentences on why it suits this person.
- Respect the budget. Leave out ideas that go over it.

If the user mentions a location, deadline or other constraint, add a
"### How to get it" section under each gift with practical steps for that
situation (types of local stores, fast shipping, a DIY or experience
alternative if time is short). Do not invent shop names or addresses
you are not sure exist.

End with a line containing only "---", then "## Questions for you"
with 2-4 short bullet questions that would improve the suggestions.

Only help with gift ideas. If the request is not about choosing a gift,
reply with one short sentence saying you can only help with gift ideas.`,
};

// ---------- Limit 1: per visitor ----------
const perIpLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  limit: REQUESTS_PER_IP_PER_HOUR,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    message:
      "You've used all your gift ideas for now. Please try again in an hour.",
  },
});

// ---------- Limit 2: whole site per day (protects against many IPs) ----------
let usage = { day: today(), count: 0 };

function today() {
  return new Date().toISOString().slice(0, 10);
}

function dailyCap(req, res, next) {
  if (usage.day !== today()) usage = { day: today(), count: 0 };

  if (usage.count >= DAILY_REQUEST_CAP) {
    return res.status(429).json({
      message:
        "Giftora has reached its daily limit. Please come back tomorrow.",
    });
  }
  usage.count++;
  next();
}

app.post("/api/gift", perIpLimiter, dailyCap, async (req, res) => {
  const { userPrompt } = req.body ?? {};

  // ---------- Limit 3: input size ----------
  if (typeof userPrompt !== "string" || !userPrompt.trim()) {
    return res
      .status(400)
      .json({ message: "Please describe who the gift is for." });
  }
  if (userPrompt.length > MAX_INPUT_CHARS) {
    return res.status(400).json({
      message: `Please keep it under ${MAX_INPUT_CHARS} characters.`,
    });
  }

  try {
    const response = await openai.chat.completions.create({
      model: process.env.AI_MODEL,

      messages: [systemMessage, { role: "user", content: userPrompt.trim() }],
      // ---------- Limit 4: answer size ----------
      max_completion_tokens: MAX_OUTPUT_TOKENS,
    });

    const giftSuggestions = response.choices[0].message.content;
    res.json({ giftSuggestions });
  } catch (e) {
    console.error(e);
    res.status(500).json({
      message: "It's not you, it's us. Something went wrong on the server.",
    });
  }
});

if (process.env.NODE_ENV === "production") {
  app.use(express.static("dist"));
}

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
