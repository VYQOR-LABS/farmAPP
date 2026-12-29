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
