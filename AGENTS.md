# Repository Guidelines

## Project Structure

ShopLedger is a small CommonJS/Express application. `server.js` starts the app; `routes/` contains API handlers; `lib/` holds order, inventory, pricing, tax, ledger, report, date, and invoice logic. The browser interface is in `public/` (`index.html`, `css/`, and `js/`). Runtime JSON data lives in `data/db.json`. Tests are in `test/` and use in-memory fixtures.

## Development Commands

- `npm install` installs dependencies; use `npm.cmd install` in PowerShell if script execution blocks `npm`.
- `npm start` runs the server at `http://localhost:3000` (PowerShell: `npm.cmd start`). Set `PORT` to use another port.
- `node --test` runs the repository's Node.js tests. There is no build step. The current `npm test` script is a placeholder and is not the test runner.

## Code Style

Use the existing CommonJS style (`require` and `module.exports`), two-space indentation, semicolons, and single-quoted strings. Keep route handlers focused on HTTP input/output and place reusable business logic in `lib/`. Use descriptive camelCase names for functions and variables. Avoid adding dependencies for small utilities.

## Testing Guidelines

Use Node's built-in `node:test` and `node:assert/strict`; name test files `test/*.test.js`. Prefer deterministic in-memory fixtures. Do not read or write `data/db.json` from tests. Cover both successful calculations and invalid inputs, and run `node --test` before submitting changes.

## Commits and Pull Requests

The available Git history has only an initial commit, so no established commit format is visible. Use a short imperative subject, such as `Fix order date filtering`. Pull requests should describe the behavior changed, list the verification command and result, and include UI screenshots when visible interface behavior changes. Mention any data format or configuration impact.

## Data and Configuration

Application defaults and shop settings are in `config.js`; keep secrets out of source control. Treat `data/db.json` as mutable local application data: use isolated copies for manual API checks and do not overwrite it during tests.
