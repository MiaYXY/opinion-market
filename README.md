# Opinion Market

Opinion Market is a Next.js App Router MVP for binary opinion markets. Users can
sign in, submit questions, vote yes/no on published markets, and admins can
review submissions before they go live.

## Updated project structure

```text
app/
  (public)/              public home, markets list, market detail, categories
  admin/                 admin dashboard, review queue, market management
  api/
    auth/                email OTP auth endpoints + NextAuth route
    questions/submit     submission API
    votes                vote API
  auth/signin            login page
  dashboard/             signed-in user pages
  market/[id]            ID-based market route that redirects to the canonical slug
  submit/                authenticated submission page
components/
  admin/                 moderation and admin tables/actions
  auth/                  sign-in + account setup UI
  market/                cards, detail UI, vote panel
  submit/                submit question form
  ui/                    shared layout and empty/loading states
lib/
  auth/                  auth config, session helpers, admin email allowlist
  db/                    Prisma client
  services/              admin, market, vote, email auth, logging
prisma/
  schema.prisma
  migrations/
  seed.ts
```

## Core MVP flow

- Public users can browse markets at `/` and `/markets`
- Signed-in users can:
  - log in with email verification code
  - submit a question at `/submit`
  - vote once per market
- Admins can:
  - open `/admin/review`
  - approve or reject pending submissions
  - publish approved items to the public market list

Admin access is controlled by `ADMIN_EMAILS`. Any user whose email is in that
allowlist is promoted to `ADMIN` automatically on sign-in.

## Prisma schema

The current schema is slightly richer than the bare minimum MVP because it also
stores categories, audits, and NextAuth tables, but the main persisted entities
for the app flow are:

- `User`
- `Category`
- `Question`
- `Vote`
- `QuestionAuditLog`
- `EmailVerificationCode`
- NextAuth tables: `Account`, `Session`, `VerificationToken`

The submission lifecycle is:

- user submission: `status=DRAFT`, `reviewStatus=PENDING`
- admin approval: `status=PUBLISHED`, `reviewStatus=APPROVED`
- admin rejection: `status=DRAFT`, `reviewStatus=REJECTED`

Votes are persisted in PostgreSQL and survive refreshes.

## Environment variables

Copy `[.env.example](/Users/mia/Desktop/opinion-market/.env.example)` to
`.env.local` and set:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/opinion_market"
AUTH_SECRET="your-random-32+-character-secret"
NEXTAUTH_SECRET="same-value-as-auth-secret"
NEXTAUTH_URL="http://localhost:3000"
ADMIN_EMAILS="you@example.com,teammate@example.com"

EMAIL_SERVER_HOST="smtp.example.com"
EMAIL_SERVER_PORT="587"
EMAIL_SERVER_USER="smtp-user"
EMAIL_SERVER_PASSWORD="smtp-password"
EMAIL_FROM="Opinion Market <no-reply@example.com>"
```

Optional providers can be added later, but they are not required for the MVP.

## Local run steps

1. Start PostgreSQL in Docker:

```bash
docker start opinion-postgres
```

If the container does not exist:

```bash
docker run --name opinion-postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=opinion_market \
  -p 5432:5432 \
  -d postgres
```

2. Install dependencies:

```bash
npm install
```

3. Apply migrations:

```bash
npx prisma migrate deploy
```

For a fresh local database you can also use:

```bash
npx prisma migrate reset
```

4. Seed development data:

```bash
npm run prisma:seed
```

5. Start the app:

```bash
npm run dev
```

## Migration steps

Local development:

```bash
npx prisma migrate dev --name your_change_name
```

Production / Vercel:

```bash
npx prisma migrate deploy
```

This project also runs `prisma generate` automatically on `postinstall`.

## Vercel deployment steps

1. Create a PostgreSQL database on Neon or Supabase
2. Copy the production connection string into Vercel as `DATABASE_URL`
3. Add these Vercel env vars:

```env
DATABASE_URL=
AUTH_SECRET=
NEXTAUTH_SECRET=
NEXTAUTH_URL=
ADMIN_EMAILS=
EMAIL_SERVER_HOST=
EMAIL_SERVER_PORT=
EMAIL_SERVER_USER=
EMAIL_SERVER_PASSWORD=
EMAIL_FROM=
```

4. In Vercel, set `NEXTAUTH_URL` to your public app URL
5. Deploy the project
6. Run migrations against production:

```bash
npx prisma migrate deploy
```

7. Sign in with an email in `ADMIN_EMAILS`
8. Open `/admin/review` and verify the admin flow

## Cookie recovery note

If you see `JWT_SESSION_ERROR` or `JWEDecryptionFailed`, clear these cookies for
your app domain and sign in again:

- `next-auth.session-token`
- `__Secure-next-auth.session-token`
- `authjs.session-token`
- `__Secure-authjs.session-token`

This usually happens after changing auth secrets.

## Test checklist

- user can sign in with email code
- user can open `/submit`
- user can submit a question
- admin email can access `/admin/review`
- admin can approve a pending submission
- approved market appears on `/` and `/markets`
- user can vote yes/no on a published market
- refresh keeps submissions and votes because data is stored in PostgreSQL
