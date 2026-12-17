# deliveries MCP server

A simple MCP server (Node.js, ES modules) that lets an agent consult, add
and remove student deliveries in `data/lliuraments.json` without editing
the file by hand.

## Tools

- **`list_pending`** — optional parameter `group` (string). For each
  student (or only those of the given group), returns the practices they
  have not delivered yet.
- **`add_delivery`** — parameters `studentId` (integer), `practiceId`
  (integer) and `date` (string, `YYYY-MM-DD`). Adds the delivery to
  `deliveries` and saves the file. Returns a clear error, saving nothing,
  if the student or the practice does not exist, the date is not a real
  `YYYY-MM-DD` date, or the student already delivered that practice.
- **`remove_delivery`** — parameters `studentId` (integer) and
  `practiceId` (integer). Removes that delivery from `deliveries` and
  saves the file. Returns an error if the delivery does not exist.

The data file is saved as JSON with 2-space indentation. Its path is
resolved from this file's location (`import.meta.url`), not from the
current working directory.

## Installation

```sh
npm install
```

Dependencies: only the official `@modelcontextprotocol/sdk` and `zod`.

## Tests

```sh
npm test
```

Runs `node --test` on `server.test.js`. The tests exercise the exported
pure functions (`getPending`, `addDelivery`, `removeDelivery`,
`isValidDate`) with sample data; they never read or modify
`data/lliuraments.json`.

## Registration in OpenCode

Add it to the project's `opencode.json` as a local MCP server:

```json
{
  "mcp": {
    "deliveries": {
      "type": "local",
      "command": ["node", ".agents/mcp/deliveries/server.js"],
      "enabled": true
    }
  }
}
```
