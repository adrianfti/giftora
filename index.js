import { marked } from "marked";
import DOMPurify from "dompurify";
import { autoResizeTextarea, setLoading } from "./utils.js";

const giftForm = document.getElementById("gift-form");
const userInput = document.getElementById("user-input");
const outputContent = document.getElementById("output-content");

function start() {
  userInput.addEventListener("input", () => autoResizeTextarea(userInput));
  giftForm.addEventListener("submit", handleGiftRequest);
}

async function handleGiftRequest(e) {
    e.preventDefault();

    const userPrompt = userInput.value.trim();
    if(!userPrompt) return;

    setLoading(true);

    try {
        const response = await fetch("/api/gift", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({ userPrompt })
        })

        const data = await response.json();

        if (!response.ok) {
            // 429 = limit reached, 400 = bad input: show the server's message
            outputContent.textContent = data.message || "Something went wrong. Please try again.";
            return;
        }

        const giftSuggestions = data.giftSuggestions;
        const html = marked.parse(giftSuggestions);
        const safeHTML = DOMPurify.sanitize(html);
        outputContent.innerHTML = safeHTML;

    } catch (error) {
        console.error(error);
        outputContent.textContent = "Sorry, I can't access what I need right now. Please try again in a bit."
    } finally {
        setLoading(false);
    }
}

start();