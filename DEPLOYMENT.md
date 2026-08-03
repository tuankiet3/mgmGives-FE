# Deploy frontend on Vercel

This Vite SPA is ready for Vercel. `vercel.json` provides the history fallback required by React Router, so direct visits to nested routes load `index.html` instead of returning 404.

Container deployments use the Paketo configuration in `project.toml`; the repository no longer maintains a hand-written Dockerfile.

## Vercel project settings

1. Import this GitHub repository and select the `develop` branch for production.
2. Keep the detected framework preset as **Vite**.
3. Keep the build command from `vercel.json` and use `dist` as the output directory.
4. Add the WebSocket Production environment variable shown below. `VITE_API_URL` is documented for clarity but is forced to `/api` by the version-controlled build command.

| Variable | Value |
| --- | --- |
| `VITE_API_URL` | `/api` |
| `VITE_WS_URL` | `https://YOUR-RENDER-SERVICE.onrender.com/ws` |

`VITE_API_URL=/api` sends API and Google OAuth requests through the same Vercel origin. The specific rewrites in `vercel.json` forward those requests to Render before the SPA fallback runs. This keeps the authentication cookies first-party, including in browsers that block cross-site cookies. Keep `VITE_WS_URL` pointed directly at the HTTPS Render WebSocket endpoint.

The production build intentionally fails when `VITE_API_URL` is missing. This prevents a public deployment from silently sending requests to `localhost`.

## Connect the backend

After Vercel assigns the final domain, update the Render environment:

- `APP_ALLOWED_ORIGINS=https://YOUR-VERCEL-SITE.vercel.app`
- `FRONTEND_URL=https://YOUR-VERCEL-SITE.vercel.app`
- `GOOGLE_REDIRECT_URI=https://YOUR-VERCEL-SITE.vercel.app/login/oauth2/code/google`
- `PAYOS_CANCEL_URL=https://YOUR-VERCEL-SITE.vercel.app/donation/cancel`
- `PAYOS_RETURN_URL=https://YOUR-VERCEL-SITE.vercel.app/donation/success`

Add the same `GOOGLE_REDIRECT_URI` to the Google OAuth client's authorized redirect URIs, then redeploy the backend. If you attach a custom domain later, add it to `APP_ALLOWED_ORIGINS` as a comma-separated second origin and register its OAuth callback too.

## Smoke test

- Open a nested route directly and refresh it.
- Register, verify email, log in, refresh the browser, and log out.
- Confirm images, file downloads, dashboard updates, task updates, and notifications.
- Test Google OAuth, Webex callbacks, and a PayOS sandbox payment if those features are shown in the demo.
