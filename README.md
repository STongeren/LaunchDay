This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

### Local feedback demo

New registration pages are for free hackathons with a refundable test deposit of €1–€5. The public count uses confirmed simulator deposits, one registration per email address. Existing links remain usable.

With Node.js 22 or newer, run `npm ci` once, then `npm run demo`. Open [Proof on localhost](http://127.0.0.1:3198/). The command creates or updates the local SQLite database, adds the sample pre-order page, and starts a local build with the Mollie simulator. Creating an event, reserving, check-in, and the simulated refund all use this database.

Keep the server running while showing the demo on this computer or sharing your screen. The server listens on loopback. SQLite data stays in `prisma/dev.db-feedback` between runs. The generated local secrets stay in the ignored `.env.feedback.local`. To use another local port, set `PROOF_DEMO_PORT` before running the command.

Open [Organizers](http://127.0.0.1:3198/organizer) to create a local account. New events published while signed in appear in **My events**. To add an older event, sign in, open its saved private dashboard link and choose **Add to my events**. The account then controls dashboard access. The local account flow uses a password and does not send verification or recovery emails.

### Database

To run locally against Supabase when it is ready, stop the demo. Open **Connect** in the Proof project dashboard and set `DATABASE_URL` to the **Session pooler** PostgreSQL URL in the ignored `.env` file. Substitute the database password, URL-encode any reserved characters in it, and add `schema=proof&sslmode=require` to the query string. Set the server-side `HMAC_SECRET` and the local `PUBLIC_URL` to match the app's port. For the event refund simulator, set `MOLLIE_SIMULATOR=1` and leave `MOLLIE_API_KEY` empty.

Check the connection with `node scripts/prisma.mjs db pull --print`. This reads the schema without changing it. Once the connection and tables are confirmed, start with `npm run dev`, which regenerates Prisma for PostgreSQL. Use the same database provider when building and running a production build. For a serverless deployment, use the transaction pooler with `pgbouncer=true` for `DATABASE_URL` and the session pooler for `DIRECT_URL`. Use the same schema in both URLs. [Supabase Prisma setup](https://supabase.com/docs/guides/database/prisma)

Setting a new connection URL switches databases. Existing SQLite rows stay in the SQLite file and need a separate import if they should appear in Supabase.

#### Supabase production handoff

The Vercel build requires a hosted PostgreSQL `DATABASE_URL`. It rejects SQLite, a missing connection URL, and loopback PostgreSQL addresses. Share the existing public Vercel URL with visitors.

Review the SQL in order before deploying to [Proof production](https://proof-launchday.vercel.app/):

1. `prisma/sql/bootstrap.sql` initializes the private `proof` schema and its six base tables. Run it only against a fresh schema.
2. `prisma/sql/event-schedule.sql` adds `EventSettings`.
3. `prisma/sql/event-types.sql` adds the event category and custom category fields.
4. `prisma/sql/event-reservations.sql` adds the private guest list and columns for event policies and refund tracking.
5. `prisma/sql/organizers.sql` adds organizer accounts, sessions and the event ownership link. Apply this migration before running code that reads event ownership against Supabase. The demo login is enabled by `PROOF_ORGANIZER_ACCOUNTS=1` on a loopback URL.

These files define tables and do not copy existing data. Check which tables already exist before applying SQL. If migrating existing campaigns or certificates, preserve their IDs, relationships, and the existing `HMAC_SECRET` and `SIGNING_KEY`.

Set `DATABASE_URL`, `PUBLIC_URL`, `HMAC_SECRET`, and `SIGNING_KEY` in Vercel's Production environment. Keep the original Mollie test configuration, or configure `MOLLIE_SIMULATOR=1` and `MOLLIE_SIMULATOR_SECRET` for a simulated checkout. Use `npm run build` to generate Prisma for the selected database provider.

Event deposits require the Mollie simulator or a Mollie test key. The host can check in and request a full test refund from the private dashboard. The simulator confirms refunds immediately. Mollie test refunds may remain requested or require review. Proof applies no no-show charge or 1% fee in this test flow.

Mollie supports holding funds on supported cards with manual capture. Check-in can release an authorization. A later review would have to account for the consent terms, cancellation, evidence, an appeal window, and the payment-specific `captureBefore` deadline before any no-show capture. iDEAL is absent from Mollie's manual-capture list. [Mollie authorization guide](https://docs.mollie.com/docs/place-a-hold-for-a-payment)

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
