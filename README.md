# mgmGives Frontend

[![Frontend CI](https://github.com/tuankiet3/mgmGives-FE/actions/workflows/ci.yml/badge.svg?branch=develop)](https://github.com/tuankiet3/mgmGives-FE/actions/workflows/ci.yml)

React frontend for the mgmGives charity campaign management platform.

## Stack

- React 19, TypeScript, and Vite
- React Query and React Router
- Vitest, Testing Library, and MSW
- Biome for linting and formatting
- Paketo Web Servers Buildpack with NGINX

## Develop locally

```bash
npm ci
npm run dev
```

The default local endpoints are documented in `.env.example`.

## Quality checks

```bash
npm run check
npm run test:coverage
npm run audit:ci
```

## Production build

The production build requires a secure API URL or a same-origin path:

```bash
VITE_API_URL=/api VITE_WS_URL=/ws npm run build
```

PowerShell:

```powershell
$env:VITE_API_URL='/api'
$env:VITE_WS_URL='/ws'
npm run build
```

## Build a Paketo image

Install the [pack CLI](https://buildpacks.io/docs/for-platform-operators/how-to/integrate-ci/pack/) and start Docker, then run:

```bash
pack build mgm-gives-fe:local
docker run --rm -e PORT=8080 -e BACKEND_HOST=host.docker.internal -p 3000:8080 mgm-gives-fe:local
```

`project.toml` selects the Paketo Ubuntu Noble builder and Web Servers buildpack. The buildpack installs Node only for compilation, then serves `dist` through a non-root NGINX runtime with SPA, API proxy, media, and WebSocket routing.

## Deployment

Jenkins builds and publishes the Paketo image for `develop`, `release/*`, and `master`. The Vercel deployment path remains supported; see [DEPLOYMENT.md](DEPLOYMENT.md).
