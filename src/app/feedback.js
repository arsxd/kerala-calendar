// Sends one message to the maintainer's inbox.
import { FEEDBACK_KEY } from "./site.js";

export async function sendFeedback({ message, email, about, trap }, key = FEEDBACK_KEY) {
  if (trap) return true; // a bot filled the hidden field
  const response = await fetch("https://api.web3forms.com/submit", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ access_key: key, subject: `Kerala Calendar: ${about || "feedback"}`, message: message.slice(0, 2000), email: email || undefined, page: about }),
    signal: AbortSignal.timeout(15000),
  });
  return response.ok && (await response.json()).success === true;
}
