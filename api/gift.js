// Vercel serverless function: POST /api/gift
// Limits are stored in Upstash Redis, so they hold across all function instances.
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import {
  LIMITS,
  MESSAGES,
  validatePrompt,
  getGiftSuggestions,
} from "../lib/gift.js";

// The Vercel Marketplace integration may use either set of names
const redisUrl = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

const redis = redisUrl && redisToken ? new Redis({ url: redisUrl, token: redisToken }) : null;

const perIpLimiter = redis && new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(LIMITS.perIpPerHour, "1 h"),
  prefix: "giftora:ip",
});

const dailyLimiter = redis && new Ratelimit({
  redis,
  limiter: Ratelimit.fixedWindow(LIMITS.dailyCap, "1 d"),
  prefix: "giftora:daily",
});

function getIp(req) {
  return (
    req.headers["x-real-ip"] ||
    req.headers["x-forwarded-for"]?.split(",")[0].trim() ||
    "unknown"
  );
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ message: "Method not allowed." });
  }

  // Fail closed: without the database, the limits can't work, so don't call the AI
  if (!redis) {
    console.error("Upstash Redis is not configured.");
    return res.status(503).json({ message: MESSAGES.server });
  }

  const inputError = validatePrompt(req.body?.userPrompt);
  if (inputError) {
    return res.status(400).json({ message: inputError });
  }

  try {
    const ip = await perIpLimiter.limit(getIp(req));
    if (!ip.success) {
      return res.status(429).json({ message: MESSAGES.perIp });
    }

    const daily = await dailyLimiter.limit("all");
    if (!daily.success) {
      return res.status(429).json({ message: MESSAGES.daily });
    }

    const giftSuggestions = await getGiftSuggestions(req.body.userPrompt);
    return res.status(200).json({ giftSuggestions });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: MESSAGES.server });
  }
}
