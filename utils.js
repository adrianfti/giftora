export function checkEnvironment() {
  if (!process.env.AI_URL) {
    throw new Error("Missing AI_URL.");
  }
  if (!process.env.AI_MODEL) {
    throw new Error("Missing AI_MODEL.");
  }
  if (!process.env.AI_KEY) {
    throw new Error("Missing AI_KEY.");
  }
  console.log("Env ready.");
}

export function autoResizeTextarea(textarea) {
  textarea.style.height = "auto";
  textarea.style.height = `${textarea.scrollHeight}px`;
}

export function setLoading(isLoading) {
  const button = document.getElementById("gift-button");
  const buttonText = document.getElementById("gift-text");
  const userInput = document.getElementById("user-input");
  const outputContainer = document.getElementById("output-container");

  button.disabled = isLoading;

  if (isLoading) {
    outputContainer.classList.add("hidden");
    outputContainer.classList.remove("visible");
    userInput.style.height = "auto";

    button.classList.remove("compact");
    button.classList.add("is-loading");
    buttonText.textContent = "Wrapping ideas…";
  } else {
    outputContainer.classList.remove("hidden");
    outputContainer.classList.add("visible");

    button.classList.remove("is-loading");
    button.classList.add("compact");
    buttonText.textContent = "Unwrap Ideas";
  }
}
