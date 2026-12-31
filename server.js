import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = 3000;

// Only these are public. Add a new page or folder here, or visitors get "not found".
const PUBLIC = new Set([
  '', 'index.html', 'privacy.html', 'blog', 'film',
  'styles.css', 'script.js', 'scene.js',
  'favicon.svg', 'apple-touch-icon.png', 'share.png',
  'robots.txt', 'sitemap.xml', 'llms.txt'
]);

// What automated scanners usually ask for. The label goes in the log.
const PROBES = [
  ['environment', /(^|\/)\.?env(\.|$|\/)|\.env/i],
  ['git', /\.(git|svn|hg)(\/|$|ignore|config)/i],
  ['credentials', /\.(aws|ssh|npmrc|htpasswd|pem|key)|credential|secret|id_rsa|passwd/i],
  ['agent files', /\.(claude|cursor|mcp|codex|aider)|agents\.md|claude\.md/i],
  ['exploit', /wp-|wordpress|xmlrpc|\.php|\.aspx?|\.jsp|cgi-bin|vendor\/|phpunit|\.\.|%2e%2e|%00/i],
  ['admin', /(^|\/)(admin|administrator|login|dashboard|phpmyadmin|manager|console|actuator)(\/|\.|$)/i],
  ['server files', /(^|\/)(server\.js|package(-lock)?\.json|node_modules|src|metadata\.json|dockerfile|config)(\/|\.|$)/i],
  ['backup', /\.(sql|bak|old|zip|tar|gz|rar|7z|log|sqlite|db)$/i],
  ['api', /^\/(api|graphql|v\d+)(\/|$)/i]
];

const NOT_FOUND = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>Page not found | GRND Consulting</title>
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/styles.css"></head>
<body><main class="container" style="padding-top:128px;padding-bottom:128px"><h1>Page not found</h1>
<p class="lead">That address doesn't exist on this site.</p>
<p style="margin-top:32px"><a class="btn btn--primary" href="/">Go to the homepage</a></p></main></body></html>`;

// One JSON line per refused request. In Google Cloud Logging, search for: probe
function record(req, status) {
  const asked = req.path.slice(0, 300); // without the ?query, which could hold personal details
  let plain = asked;
  try { plain = decodeURIComponent(asked); } catch { /* keep it as sent */ }
  const match = PROBES.find(([, pattern]) => pattern.test(asked) || pattern.test(plain));
  const probe = match ? match[0] : req.method === 'GET' || req.method === 'HEAD' ? null : 'method';
  console.log(JSON.stringify({
    severity: probe ? 'WARNING' : 'INFO',
    message: `${probe ? `probe (${probe})` : 'not found'}: ${req.method} ${asked}`,
    probe, status, method: req.method, path: asked,
    // the address is kept only for suspicious requests, as the privacy notice says
    ip: probe ? String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').slice(0, 200) : undefined,
    agent: String(req.headers['user-agent'] || '').slice(0, 200)
  }));
}

function refuse(req, res) {
  record(req, 404);
  res.status(404).set('Cache-Control', 'no-store').type('html').send(NOT_FOUND);
}

app.disable('x-powered-by');

app.use((req, res, next) => {
  // No X-Frame-Options: AI Studio shows its preview inside a frame.
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Strict-Transport-Security': 'max-age=31536000',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()'
  });

  // The site only hands out files. The contact form posts to Web3Forms, not here.
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    record(req, 405);
    return res.status(405).set('Allow', 'GET, HEAD').type('text').send('Method not allowed');
  }

  let parts;
  try { parts = decodeURIComponent(req.path).split(/[\\/]+/).filter(Boolean); } catch { return refuse(req, res); }
  const hidden = parts.some((part) => part.startsWith('.') || part.includes('\0'));
  if (hidden || !PUBLIC.has(parts[0] || '')) return refuse(req, res);
  next();
});

app.use(express.static(root, { dotfiles: 'ignore', extensions: ['html'] }));
app.use(refuse);

// Never show a visitor what went wrong inside the server
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.status && error.status < 500) return refuse(req, res);
  console.error(JSON.stringify({ severity: 'ERROR', message: String(error.stack || error) }));
  res.status(500).type('text').send('Something went wrong');
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});
