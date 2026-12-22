import type { NextConfig } from "next";

/**
 * How many workers `next build` may fork to collect page data and prerender.
 *
 * Next forks one static worker per CPU minus one, and inside a container
 * `os.cpus()` reports the *host's* core count, not the container's quota. Every
 * worker loads the whole server bundle, and this app drags Shiki's grammars and
 * a resvg WASM instance per OG route in with it, so the fan-out is what spikes
 * memory the instant Next dispatches workers. On a build host that is also
 * running other things, the OOM killer takes the host down rather than the
 * build. Next strips `--max-old-space-size` from these workers on purpose
 * (`isolatedMemory` in build/index.ts), so NODE_OPTIONS cannot cap them either:
 * the worker count is the only lever there is.
 *
 * The site is ~33 routes, which one worker prerenders in about a second. Raise
 * NEXT_BUILD_CPUS on a machine with memory to spare.
 */
const cpus = Number(process.env.NEXT_BUILD_CPUS) || 1;

const nextConfig: NextConfig = {
  output: 'standalone',
  // The site has one address. The old one and www lead there, path and all, and
  // the gallery used to be at /projects. Old links to it take a single step.
  redirects: async () => {
    const has = [{ type: 'host' as const, value: '(?:dev|www)\\.richard-senger\\.com' }];
    const site = 'https://richard-senger.com';
    return [
      { source: '/projects/:path*', has, destination: `${site}/gallery/:path*`, permanent: true },
      { source: '/:path*', has, destination: `${site}/:path*`, permanent: true },
      { source: '/projects/:path*', destination: '/gallery/:path*', permanent: true },
    ];
  },
  // Paintings and music keep their names when they change, so a week, not forever.
  headers: async () => [
    {
      source: '/:dir(art|music)/:file*',
      headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=2592000' }],
    },
  ],
  experimental: {
    cpus,
    // Pages in flight per worker. The default of 8 means eight concurrent
    // renders, and the OG routes hold a WASM instance for the length of one.
    staticGenerationMaxConcurrency: 4,
  },
};

export default nextConfig;
