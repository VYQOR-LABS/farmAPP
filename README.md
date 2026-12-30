# PayAssure Farm

A mobile-first Progressive Web App for Kenyan tractor work, farmer payments, and earnings splits. It is built with Next.js App Router, strict TypeScript, and Tailwind CSS.

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Demo logins

All use password `Demo1234`.

- Driver: `254700111222`
- Sacco: `254712111221`
- Approved owner: `254711222333`

The driver starts with a first-login password-change requirement. Sacco and owner registration are available from the login page.

## Commands

- `npm run dev` - local development
- `npm test` - split and role-access unit tests
- `npm run lint` - ESLint
- `npm run build` - production build

## Run with Docker

Docker Compose builds and runs the production Next.js container:

```bash
cp .env.docker.example .env
```

Replace `PAYMENT_WEBHOOK_SECRET` in `.env` with a long random secret shared with the
backend. For example, generate one with `openssl rand -hex 32`. Then start the app:

```bash
docker compose up --build -d
```

Open `http://localhost:3000` (or the configured `APP_PORT`). The container uses
`FARM_API_BASE_URL` at runtime to reach the PayAssure API. Its default,
`http://host.docker.internal:3015`, is for an API running on the Docker host. If the
API runs in another container, set this to an address reachable from the web
container, such as `http://api:3015` on a shared Docker network.

Set `USE_MOCK_API=true` to run with in-memory demo data instead of the API. This
repository does not include the separate PayAssure API service. Check the container
with `docker compose ps`, view logs with `docker compose logs -f web`, and stop it
with `docker compose down`.

## API switch

The workspace is configured for the local PayAssure API:

```env
USE_MOCK_API=false
NEXT_PUBLIC_FARM_API_BASE_URL=http://localhost:3015
```

Set `USE_MOCK_API=true` to use seeded demo data.

Set `USE_MOCK_API=false` to select `HttpFarmApiClient`. The HTTP client is a stubbed integration layer and must not be used until real endpoints are mapped in `lib/api/http.ts`. UI and route handlers never import mock data directly.

## Design

Dark orange, warm cream, field photography, high-contrast text, and large mobile tap targets. The app includes a manifest, app icon, service worker, and offline fallback.
# farmAPP
