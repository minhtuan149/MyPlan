This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Database setup

Set `POSTGRES_URL` (or `DATABASE_URL`) in a root `.env` file or in the deployment environment. The database role must be able to create tables in the application's schema. Set `JWT_SECRET` to a private, random value for deployed environments.

The first database query automatically creates any missing `users`, `statuses`, `tasks`, and `notes` tables. Existing tables and records are preserved. Concurrent requests wait for initialization to finish; a failed initialization is rolled back and can be retried by the next request.

`GET /api/db/init` uses the same initialization and can be called repeatedly without resetting data. It is optional; signing up or logging in no longer requires calling this endpoint first. This only creates missing tables; changes to existing table definitions need a separate migration.

Run `npm test` for the database initialization regression tests (no database connection required).

## Getting Started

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
