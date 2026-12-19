// Shared by server.js (local dev) and api/gift.js (Vercel)
import OpenAI from "openai";

export const LIMITS = {
  maxInputChars: Number(process.env.MAX_INPUT_CHARS) || 600,
  maxOutputTokens: Number(process.env.MAX_OUTPUT_TOKENS) || 2000,
  perIpPerHour: Number(process.env.REQUESTS_PER_IP_PER_HOUR) || 5,
  dailyCap: Number(process.env.DAILY_REQUEST_CAP) || 100,
};

export const MESSAGES = {
  perIp: "You've used all your gift ideas for now. Please try again in an hour.",
  daily: "Giftora has reached its daily limit. Please come back tomorrow.",
  server: "It's not you, it's us. Something went wrong on the server.",
};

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

// Returns an error message, or null if the input is fine
export function validatePrompt(userPrompt) {
  if (typeof userPrompt !== "string" || !userPrompt.trim()) {
    return "Please describe who the gift is for.";
  }
  if (userPrompt.length > LIMITS.maxInputChars) {
    return `Please keep it under ${LIMITS.maxInputChars} characters.`;
  }
  return null;
}

let openai;

export async function getGiftSuggestions(userPrompt) {
  openai ??= new OpenAI({
    apiKey: process.env.AI_KEY,
    baseURL: process.env.AI_URL,
  });

  const response = await openai.chat.completions.create({
    model: process.env.AI_MODEL,
    // A fresh conversation for every request (never shared between visitors)
    messages: [systemMessage, { role: "user", content: userPrompt.trim() }],
    max_completion_tokens: LIMITS.maxOutputTokens,
  });

  return response.choices[0].message.content;
}
