export default defineEventHandler((event) => {
  setHeader(event, 'Content-Type', 'text/plain; charset=utf-8')
  setHeader(event, 'Cache-Control', 'public, max-age=3600')
  const config = useRuntimeConfig(event)
  const base = String(config.public.siteUrl || 'https://augur.badhope.top').replace(/\/+$/, '')
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    'Disallow: /admin',
    'Disallow: /me',
    'Disallow: /ledger',
    'Disallow: /login',
    'Disallow: /reading/',
    'Disallow: /s/',
    '',
    `Sitemap: ${base}/sitemap.xml`,
    '',
  ].join('\n')
})
