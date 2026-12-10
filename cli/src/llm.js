import { TOOL_DEFINITIONS } from "./tools.js";

/**
 * Sends a chat completion request to the model and returns the assistant
 * message.
 *
 * The environment variables are read inside the function, not at module
 * load time, because app.js loads settings.env after the imports.
 *
 * @param {Array<object>} messages - The conversation messages.
 * @returns {Promise<object>} The message returned by the model.
 */
export async function callModel(messages) {
  const baseUrl = process.env.OPENAI_BASE_URL;
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL;
  const temperature = process.env.TEMPERATURE;
  const maxTokens = process.env.MAX_TOKENS;

  if (!baseUrl) {
    throw new Error("OPENAI_BASE_URL is not set");
  }
  if (!model) {
    throw new Error("OPENAI_MODEL is not set");
  }

  const body = {
    model,
    messages,
    tools: TOOL_DEFINITIONS,
    tool_choice: "auto",
    temperature: Number(temperature),
    max_tokens: Number(maxTokens),
  };

  const headers = {
    "Content-Type": "application/json",
  };
  if (apiKey) {
    headers["Authorization"] = `Bearer ${apiKey}`;
  }

  console.log("REQUEST SENT TO MODEL");
  console.log(JSON.stringify(body, null, 2));

  const response = await fetch(baseUrl, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Model request failed (${response.status}): ${text}`);
  }

  const data = await response.json();

  console.log("MODEL RESPONSE");
  console.log(JSON.stringify(data.choices[0].message, null, 2));

  console.log("FINISH REASON");
  console.log(data.choices[0].finish_reason);

  return data.choices[0].message;
}