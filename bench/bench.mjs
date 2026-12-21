#!/usr/bin/env node
// Model benchmark: measures tokens per second and answer correctness
// for a list of chat completion models. Run from the repository root:
//   node bench/bench.mjs

import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const SETTINGS_FILE = join(ROOT, 'cli', 'settings.env');
const LOCAL_ENV_FILE = join(ROOT, 'bench', 'local.env');
const RESULTS_FILE = join(ROOT, 'bench', 'results.json');

const REQUEST_TIMEOUT_MS = 180_000; // 180 seconds per request
const MAX_TOKENS = 1500;
const TEMPERATURE = 0;

// Parse a KEY=VALUE env file and return its entries as an object.
// Values may be wrapped in single or double quotes, which are stripped.
function parseEnvFile(text) {
  const env = {};
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
      (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
    ) {
      value = value.slice(1, -1);
    }
    env[key] = value;
  }
  return env;
}

// Send one chat completion request and return the parsed response body.
async function chatCompletion(baseUrl, apiKey, model, prompt) {
  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
  const response = await fetch(baseUrl, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      messages: [{ role: 'user', content: prompt }],
      temperature: TEMPERATURE,
      max_tokens: MAX_TOKENS,
      stream: false,
    }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response.json();
}

// Remove <think>...</think> blocks (reasoning models) from an answer.
function stripThinkBlocks(text) {
  return text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
}

// Short one-line description of a failure.
function describeError(error) {
  if (error.name === 'TimeoutError' || error.name === 'AbortError') {
    return 'request timed out';
  }
  const cause = error.cause;
  if (cause && cause.code === 'ECONNREFUSED') {
    return 'server not reachable';
  }
  if (error.message && error.message.startsWith('HTTP ')) {
    return error.message;
  }
  return 'request failed';
}

// Build the model list from cli/settings.env and, if present, bench/local.env.
async function buildModels() {
  let settings;
  try {
    settings = parseEnvFile(await readFile(SETTINGS_FILE, 'utf8'));
  } catch {
    console.error(`Missing settings file: ${SETTINGS_FILE}`);
    process.exit(1);
  }
  const apiKey = settings.OPENAI_API_KEY || '';
  if (!apiKey) {
    console.error('Missing key: write your IETI key in cli/settings.env (OPENAI_API_KEY)');
    process.exit(1);
  }
  const baseUrl = settings.OPENAI_BASE_URL || '';
  const models = [
    { model: 'active-model', baseUrl, apiKey, where: 'course server' },
    { model: 'deepseek-flash', baseUrl, apiKey, where: 'course server' },
  ];
  if (existsSync(LOCAL_ENV_FILE)) {
    const local = parseEnvFile(await readFile(LOCAL_ENV_FILE, 'utf8'));
    models.push({
      model: local.LOCAL_MODEL || '',
      baseUrl: local.LOCAL_BASE_URL || '',
      apiKey: local.LOCAL_API_KEY || '', // may be empty
      where: local.LOCAL_WHERE || '',
    });
  }
  return models;
}

// Measure tokens per second: run the story prompt three times, one after
// another, and return the three per-request rates (rounded to one decimal)
// and their median.
async function measureSpeed(entry, log) {
  const prompt = 'Write a story of about 200 words about a lighthouse keeper.';
  const rates = [];
  for (let i = 1; i <= 3; i++) {
    const started = Date.now();
    const data = await chatCompletion(entry.baseUrl, entry.apiKey, entry.model, prompt);
    const seconds = (Date.now() - started) / 1000;
    const tokens = data.usage?.completion_tokens ?? 0;
    const rate = seconds > 0 ? tokens / seconds : 0;
    rates.push(rate);
    log(`speed run ${i}/3: ${rate.toFixed(1)} tokens/s`);
  }
  rates.sort((a, b) => a - b);
  const round1 = (value) => Math.round(value * 10) / 10;
  return {
    runs: rates.map(round1),
    median: round1(rates[1]), // median of three values
  };
}

// Check correctness with three questions, one request each.
async function checkCorrectness(entry, log) {
  const questions = [
    {
      prompt: 'What is 17 times 23? Answer with the number only.',
      check: (answer) => answer.includes('391'),
    },
    {
      prompt:
        'A class has 28 students. Three quarters of them handed in the assignment, and 5 of those were late. How many handed it in on time? Answer with the number only.',
      check: (answer) => answer.includes('16'),
    },
    {
      prompt:
        'If March 14 is a Friday, what day of the week is March 31 of the same year? Answer with the day only.',
      check: (answer) => answer.toLowerCase().includes('monday'),
    },
  ];
  let correct = 0;
  for (let i = 0; i < questions.length; i++) {
    const data = await chatCompletion(entry.baseUrl, entry.apiKey, entry.model, questions[i].prompt);
    const answer = stripThinkBlocks(
      data.choices?.[0]?.message?.content ?? ''
    );
    const ok = questions[i].check(answer);
    if (ok) correct++;
    log(`question ${i + 1}/3: ${ok ? 'correct' : 'wrong'}`);
  }
  return correct;
}

// Run the full benchmark for one model and return its result row.
async function runModel(entry) {
  const result = {
    model: entry.model,
    where: entry.where,
    tokensPerSecond: null,
    runs: [],
    correct: 0,
    total: 3,
    error: '',
  };
  const log = (message) => console.log(`[${entry.model}] ${message}`);
  try {
    const speed = await measureSpeed(entry, log);
    result.tokensPerSecond = speed.median;
    result.runs = speed.runs;
    result.correct = await checkCorrectness(entry, log);
  } catch (error) {
    result.error = describeError(error);
    log(`error: ${result.error}`);
  }
  return result;
}

// Print the final table with fixed-width columns.
function printTable(results) {
  const rows = results.map((r) => ({
    model: r.model,
    where: r.where,
    'tokens per second': r.tokensPerSecond === null ? '-' : r.tokensPerSecond.toFixed(1),
    correct: `${r.correct}/${r.total}`,
    error: r.error || '-',
  }));
  const headers = Object.keys(rows[0]);
  const widths = headers.map((h) =>
    Math.max(h.length, ...rows.map((row) => String(row[h]).length))
  );
  const line = (cells) =>
    cells.map((cell, i) => String(cell).padEnd(widths[i])).join('  ');
  console.log('');
  console.log(line(headers));
  console.log(widths.map((w) => '-'.repeat(w)).join('  '));
  for (const row of rows) {
    console.log(line(headers.map((h) => row[h])));
  }
}

async function main() {
  const models = await buildModels();
  const results = [];
  for (const entry of models) {
    results.push(await runModel(entry));
  }
  printTable(results);
  const output = {
    date: new Date().toISOString(),
    results,
  };
  await writeFile(RESULTS_FILE, JSON.stringify(output, null, 2) + '\n', 'utf8');
  console.log(`\nResults saved to ${RESULTS_FILE}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
