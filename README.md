# Home Renovation Tracker

A web app for a homeowner to follow the renovation of a house: budget, expenses and invoices,
contractors, and the calendar of interventions. The interface is in French, amounts are in euros
and dates are DD/MM/YYYY.

![Dashboard with the budget bar, monthly spending, recent expenses and upcoming interventions](docs/screenshots/dashboard.png)

## Features

The screenshots use made-up sample data.

### Expenses

Record each expense with its category, contractor, payment status and invoices (PDF or image).
Filter by category, date and payment status, sort any column, or group by category with subtotals.

![Expense list with filters, totals and edit and delete buttons](docs/screenshots/expenses.png)

Partial payments are supported: only the part already paid counts as spent.

![Form for editing a partially paid expense](docs/screenshots/expense-form.png)

### Contractors

Keep contact details in one place, with the expenses and interventions linked to each contractor.

![List of contractors with contact details and amounts](docs/screenshots/contractors.png)

### Calendar

Plan interventions by month or week, and drag them to reschedule. Planned, ongoing, completed and
cancelled work each have their own look.

![Monthly calendar with interventions in different states](docs/screenshots/calendar.png)

### On a phone

The layout adapts to phones and tablets.

<p>
  <img src="docs/screenshots/mobile-dashboard.png" width="250" alt="Dashboard on a phone">
  <img src="docs/screenshots/mobile-expenses.png" width="250" alt="Expenses on a phone">
  <img src="docs/screenshots/mobile-calendar.png" width="250" alt="Calendar on a phone">
</p>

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
