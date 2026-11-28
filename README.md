This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

### Database

For local SQLite, set `DATABASE_URL="file:./dev.db"` in the ignored `.env` file. To use Supabase instead, open **Connect** in the Proof project dashboard and put the **Session pooler** PostgreSQL URL in that same variable. Substitute the database password, URL-encode any reserved characters in it, and add `schema=proof&sslmode=require` to the query string. Keep the connection string server-side.

Run `npm run db:push` to initialize an empty Proof database, then `npm run dev`. Use the same database provider when building and running a production build. For a serverless deployment, use the transaction pooler with `pgbouncer=true` for `DATABASE_URL` and the session pooler for `DIRECT_URL`. Use the same schema in both URLs. [Supabase Prisma setup](https://supabase.com/docs/guides/database/prisma)

Setting a new connection URL switches databases. Existing SQLite rows stay in the SQLite file and need a separate import if they should appear in Supabase.

#### Supabase production handoff

Review the SQL in order before deploying to [Proof production](https://proof-launchday.vercel.app/):

1. `prisma/sql/bootstrap.sql` initializes the private `proof` schema and its six base tables. Run it only against a fresh schema.
2. `prisma/sql/event-schedule.sql` adds `EventSettings`.
3. `prisma/sql/event-types.sql` adds the event category and custom category fields.
4. `prisma/sql/event-reservations.sql` adds the private guest list and columns for event policies and refund tracking.

These files define tables and do not copy existing data. Check which tables already exist before applying SQL. If migrating existing campaigns or certificates, preserve their IDs, relationships, and the existing `HMAC_SECRET` and `SIGNING_KEY`.

Set `DATABASE_URL`, `PUBLIC_URL`, `HMAC_SECRET`, and `SIGNING_KEY` in Vercel's Production environment. Keep the original Mollie test configuration, or configure `MOLLIE_SIMULATOR=1` and `MOLLIE_SIMULATOR_SECRET` for a simulated checkout. Use `npm run build` to generate Prisma for the selected database provider.

Event deposits require the Mollie simulator or a test key. The private dashboard can list paid reservations and their booking codes. Check-in, cancellation, and refunds for events are only simulated at `/event-demo` and are not connected to paid reservations. Proof does not collect a no-show charge or charge a 1% event fee in this test flow.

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
