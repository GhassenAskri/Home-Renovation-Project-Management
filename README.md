# Suivi de chantier

A web app for a homeowner to follow the renovation of a house: budget, expenses and invoices,
contractors, and the calendar of interventions. The interface is in French, amounts are in euros
and dates are DD/MM/YYYY.

## Run it

Needs [Node.js](https://nodejs.org) 22.14 or later (check with `node --version`).

```bash
npm install
npm run build
npm start          # http://localhost:3000
```

To look around with made-up data first, kept apart from yours:

```bash
npm run demo:seed
npm run demo
```

## Your data

Everything is in the `data/` folder: the SQLite database (`renovation.db`) and the attached files
(`uploads/`). To back up, stop the app and copy the folder. Set `DATA_DIR` to keep it elsewhere.
Git ignores the folder, so personal invoices are never committed.

**There is no login.** The app therefore only answers on the computer it runs on. Add
authentication before making it reachable from a network or the internet.

## How amounts are counted

- Amounts are stored in whole cents and totals are computed from the expenses on every page load.
- *Total dépensé* counts what has been paid: the full amount of a paid expense, the paid part of a
  partially paid one, nothing for an unpaid one. The rest appears as *Reste à payer*.
- *Budget restant* is the initial budget minus the total spent.
- An intervention's estimated and actual costs are for information and never enter the totals. The
  actual cost shown is the one typed in, or else the total of the linked expenses.
- Adding an expense with the same date and amount as another, and the same title or contractor, asks
  for confirmation first.

## Code

Next.js, TypeScript, Tailwind CSS, SQLite with Drizzle, FullCalendar.

| Folder | Role |
| --- | --- |
| `src/db` | Schema and connection. Migrations (`drizzle/`) run on startup. |
| `src/server` | Business rules and queries, independent of the interface. |
| `src/actions` | Entry points for forms: validate, call `src/server`, refresh pages. |
| `src/lib` | Money, dates, validation rules, French labels. |
| `src/components`, `src/app` | Interface and pages. |

After changing `src/db/schema.ts`, run `npm run db:generate`. Checks: `npm test`,
`npm run typecheck`, `npm run lint`.

To add a section, such as the timeline or documents, create its page in `src/app` and add it to
`SECTIONS` in `src/components/nav.tsx`. The `documents` table can already link a file to an expense,
a contractor or an intervention.
