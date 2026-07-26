# Deploy frontend on Vercel

This Vite SPA is ready for Vercel. `vercel.json` provides the history fallback required by React Router, so direct visits to nested routes load `index.html` instead of returning 404.

## Vercel project settings

1. Import this GitHub repository and select the `develop` branch for production.
2. Keep the detected framework preset as **Vite**.
3. Use `npm run build` as the build command and `dist` as the output directory.
4. Add these Production environment variables:

| Variable | Value |
| --- | --- |
| `VITE_API_URL` | `https://YOUR-RENDER-SERVICE.onrender.com/api` |
| `VITE_WS_URL` | `https://YOUR-RENDER-SERVICE.onrender.com/ws` |

Both URLs must use HTTPS in production. `VITE_WS_URL` is optional because it can be derived from `VITE_API_URL`, but setting it explicitly makes the deployment easier to inspect.

The production build intentionally fails when `VITE_API_URL` is missing. This prevents a public deployment from silently sending requests to `localhost`.

## Connect the backend

After Vercel assigns the final domain, update the Render environment:

- `APP_ALLOWED_ORIGINS=https://YOUR-VERCEL-SITE.vercel.app`
- `FRONTEND_URL=https://YOUR-VERCEL-SITE.vercel.app`
- `PAYOS_CANCEL_URL=https://YOUR-VERCEL-SITE.vercel.app/donation/cancel`
- `PAYOS_RETURN_URL=https://YOUR-VERCEL-SITE.vercel.app/donation/success`

Redeploy the backend after changing those values. If you attach a custom domain later, add it to `APP_ALLOWED_ORIGINS` as a comma-separated second origin.

## Smoke test

- Open a nested route directly and refresh it.
- Register, verify email, log in, refresh the browser, and log out.
- Confirm images, file downloads, dashboard updates, task updates, and notifications.
- Test Google OAuth, Webex callbacks, and a PayOS sandbox payment if those features are shown in the demo.
