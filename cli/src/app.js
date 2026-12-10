import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { TOOLS } from "./tools.js";
import { callModel } from "./llm.js";

// Resolve the settings file relative to this module, not the current
// working directory, so the CLI works no matter where it is launched from.
const currentDir = dirname(fileURLToPath(import.meta.url));
const settingsPath = join(currentDir, "..", "settings.env");

/**
 * Load key=value pairs from settings.env into process.env.
 *
 * - Ignores empty lines and lines starting with "#".
 * - Strips surrounding quotes from values.
 * - Stores each VARIABLE=value into process.env.
 */
function loadEnvSettings() {
  const content = readFileSync(settingsPath, "utf8");

  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();

    // Skip empty lines and comments.
    if (trimmed === "" || trimmed.startsWith("#")) {
      continue;
    }

    const separatorIndex = trimmed.indexOf("=");
    if (separatorIndex === -1) {
      continue;
    }

    const key = trimmed.slice(0, separatorIndex).trim();
    let value = trimmed.slice(separatorIndex + 1).trim();

    // Strip surrounding quotes from the value.
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    process.env[key] = value;
  }
}

loadEnvSettings();

console.log("Lliuraments CLI");

// System message describing the assistant's role and constraints.
const SYSTEM_MESSAGE = {
  role: "system",
  content:
    "You are an assistant for a teacher using a command-line tool about assignment deliveries. The user may write in Catalan, Spanish, or English. Always answer in the same language as the user. You cannot access the data directly. You can only request the available functions. Use function calling when you need information about students, their deliveries or their pending assignments. Never invent data.",
};

// Read the question from the command line: npm start -- "question".
const userMessage = process.argv.slice(2).join(" ");
if (userMessage === "") {
  console.log('Usage: npm start -- "question"');
  process.exit(1);
}

console.log("\nUSER MESSAGE");
console.log(userMessage);

// Maximum number of model calls allowed per question.
const MAX_MODEL_CALLS = 5;

// Build the conversation and run the function calling loop: call the
// model, execute any tool calls it requests, send the results back, and
// repeat until the model answers with plain text.
const messages = [SYSTEM_MESSAGE, { role: "user", content: userMessage }];

let finalAnswerFound = false;

for (let call = 1; call <= MAX_MODEL_CALLS; call += 1) {
  const message = await callModel(messages);

  if (!message.tool_calls) {
    // No tool calls: this is the final answer, unless it is empty.
    if (!message.content) {
      console.log(
        "\nEMPTY MODEL RESPONSE: no text and no tool calls. If FINISH REASON is length, raise MAX_TOKENS."
      );
      process.exit(1);
    }
    console.log("\nFINAL MODEL RESPONSE");
    console.log(message.content);
    finalAnswerFound = true;
    break;
  }

  // Append the assistant message exactly as it arrived, then execute
  // each tool call and send every result back to the model.
  messages.push(message);

  for (const toolCall of message.tool_calls) {
    const name = toolCall.function.name;
    const rawArguments = toolCall.function.arguments;

    console.log("\nTOOL CALL DETECTED");
    console.log(name);
    console.log(rawArguments);

    let result;
    try {
      const args = JSON.parse(rawArguments);
      if (name in TOOLS) {
        result = TOOLS[name](args);
      } else {
        result = { error: "unknown function" };
      }
    } catch {
      result = { error: "invalid JSON arguments" };
    }

    console.log("\nFUNCTION EXECUTED");
    console.log(JSON.stringify(result, null, 2));

    messages.push({
      role: "tool",
      tool_call_id: toolCall.id,
      content: JSON.stringify(result),
    });

    console.log("\nTOOL RESULT SENT BACK TO MODEL");
  }
}

// The loop ended without a final answer: the model call limit was reached.
if (!finalAnswerFound) {
  console.log(
    `\nMODEL CALL LIMIT REACHED: no final answer after ${MAX_MODEL_CALLS} calls.`
  );
  process.exit(1);
}
