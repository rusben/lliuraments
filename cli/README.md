# Lliuraments CLI

A minimal Node.js command-line program for the Lliuraments data. It is a
standalone program, separate from the web app.

## Requirements

- Node.js 20 or higher.
- No dependencies and no web server.

## Configuration

Copy `settings.env.example` to `settings.env` and fill in the values:

```bash
cp settings.env.example settings.env
```

`settings.env` is ignored by git (the `*.env` rule), so your API key stays
local. `settings.env.example` is committed as a template.

## Run

Ask a question by passing it as an argument:

```bash
cd cli
npm start -- "Quantes pràctiques té pendents Laia?"
```

The program sends the question to the model, executes any function calls
the model requests, sends the results back, and prints the final answer.
