import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  if (mode === 'production') {
    const apiUrl = env.VITE_API_URL?.trim();
    if (!apiUrl) {
      throw new Error('VITE_API_URL must be configured for production builds');
    }

    const isSameOriginPath = apiUrl.startsWith('/') && !apiUrl.startsWith('//');
    if (!isSameOriginPath) {
      const parsedApiUrl = new URL(apiUrl);
      if (parsedApiUrl.protocol !== 'https:') {
        throw new Error('VITE_API_URL must use HTTPS or a same-origin path in production builds');
      }
    }

    const webSocketUrl = env.VITE_WS_URL?.trim();
    const isSameOriginWebSocketPath =
      webSocketUrl?.startsWith('/') && !webSocketUrl.startsWith('//');
    if (webSocketUrl && !isSameOriginWebSocketPath && new URL(webSocketUrl).protocol !== 'https:') {
      throw new Error('VITE_WS_URL must use HTTPS or a same-origin path in production builds');
    }
  }

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      port: Number(env.PORT) || 3000,
      host: true,
      allowedHosts: true,
    },
    define: {
      global: 'window',
    },
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'react-vendor',
                test: /node_modules[\\/](?:react|react-dom|react-router|scheduler)(?:[\\/]|$)/,
                priority: 30,
              },
              {
                name: 'data-vendor',
                test: /node_modules[\\/](?:@tanstack|axios)[\\/]/,
                priority: 20,
              },
              {
                name: 'ui-vendor',
                test: /node_modules[\\/](?:@radix-ui|lucide-react|sonner)[\\/]/,
                priority: 10,
              },
            ],
          },
        },
      },
    },
  };
});
