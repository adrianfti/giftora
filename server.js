// Local development server (npm start). On Vercel, api/gift.js is used instead.
import "dotenv/config";
import express from "express";
import { rateLimit } from "express-rate-limit";
import { checkEnvironment } from "./utils.js";
import {
  LIMITS,
  MESSAGES,
  validatePrompt,
  getGiftSuggestions,
} from "./lib/gift.js";

checkEnvironment();

const app = express();

// Set TRUST_PROXY=1 if you host this server behind a proxy (Render, Railway...)
if (process.env.TRUST_PROXY) {
  app.set("trust proxy", Number(process.env.TRUST_PROXY));
}

app.use(express.json({ limit: "10kb" }));

// Limit 1: per visitor
const perIpLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: LIMITS.perIpPerHour,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: MESSAGES.perIp },
});

// Limit 2: whole site per day (kept in memory, resets on restart)
let usage = { day: today(), count: 0 };

function today() {
  return new Date().toISOString().slice(0, 10);
}

function dailyCap(req, res, next) {
  if (usage.day !== today()) usage = { day: today(), count: 0 };
  if (usage.count >= LIMITS.dailyCap) {
    return res.status(429).json({ message: MESSAGES.daily });
  }
  usage.count++;
  next();
}

app.post("/api/gift", perIpLimiter, dailyCap, async (req, res) => {
  const inputError = validatePrompt(req.body?.userPrompt);
  if (inputError) {
    return res.status(400).json({ message: inputError });
  }

  try {
    const giftSuggestions = await getGiftSuggestions(req.body.userPrompt);
    res.json({ giftSuggestions });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: MESSAGES.server });
  }
});

if (process.env.NODE_ENV === "production") {
  app.use(express.static("dist"));
}

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
