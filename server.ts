import fs from 'fs';
import path from 'path';
import express from 'express';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import multer from 'multer';
import { eq } from 'drizzle-orm';
import { db, pool } from './src/db/index.ts';
import { categories, products } from './src/db/schema.ts';
import { initAuthSecret } from './src/server/auth.ts';
import storefrontRouter from './src/server/routes/storefront.ts';
import accountRouter from './src/server/routes/account.ts';
import adminRouter from './src/server/routes/admin.ts';
import { escapeXml } from './src/server/validation.ts';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  app.set('trust proxy', 1);

  // Baseline security headers (keep iframe-friendly without X-Frame-Options: DENY)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
    next();
  });

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(cookieParser());

  await initAuthSecret();

  // Serve public assets and uploaded product images with sensible caching
  app.use('/uploads', express.static(path.resolve(process.cwd(), 'public', 'uploads'), { maxAge: '1d' }));
  app.use('/assets', express.static(path.resolve(process.cwd(), 'public', 'assets'), { maxAge: '1d' }));

  // Healthcheck
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'kinboni-api' });
  });

  // Mount REST API routers
  app.use('/api', storefrontRouter);
  app.use('/api', accountRouter);
  app.use('/api', adminRouter);

  // Return clean 404 JSON for unmatched API endpoints instead of falling through to SPA HTML
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Dynamic SEO Sitemap & Robots.txt
  app.get('/robots.txt', (req, res) => {
    const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    res.type('text/plain');
    res.send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /admin',
        'Disallow: /api/',
        `Sitemap: ${baseUrl.replace(/\/$/, '')}/sitemap.xml`,
      ].join('\n')
    );
  });

  app.get('/sitemap.xml', async (req, res) => {
    try {
      const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(
        /\/$/,
        ''
      );
      const [catRows, prodRows] = await Promise.all([
        db.select({ slug: categories.slug }).from(categories).where(eq(categories.isVisible, true)),
        db.select({ slug: products.slug }).from(products).where(eq(products.isPublished, true)),
      ]);

      const staticUrls = [
        '/',
        '/shop',
        '/track-order',
        '/about',
        '/contact',
        '/faq',
        '/shipping-policy',
        '/return-policy',
        '/privacy-policy',
        '/terms',
      ];
      const allUrls = [
        ...staticUrls,
        ...catRows.map((c) => `/category/${c.slug}`),
        ...prodRows.map((p) => `/product/${p.slug}`),
      ];

      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${allUrls
        .map((u) => `  <url><loc>${escapeXml(`${baseUrl}${u}`)}</loc></url>`)
        .join('\n')}\n</urlset>`;
      res.type('application/xml').send(xml);
    } catch (error) {
      console.error('GET /sitemap.xml failed:', error);
      res.status(500).send('Unable to generate sitemap.');
    }
  });

  // Frontend Vite Dev Middleware or Production Static Assets
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), { maxAge: '365d', immutable: true })
    );
    app.use(express.static(distDir, { maxAge: '1h' }));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build artifacts not found. Run npm run build.');
      }
    });
  }

  // Centralized error handler (never leaks raw DB/stack errors to clients)
  app.use(
    (
      err: Error & { status?: number; type?: string },
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      if (err instanceof multer.MulterError) {
        const message =
          err.code === 'LIMIT_FILE_SIZE'
            ? 'Image file is too large. Maximum allowed size is 5MB.'
            : 'Invalid file upload request.';
        res.status(400).json({ error: message });
        return;
      }
      if (err.message && err.message.includes('Only JPEG, PNG, and WebP images')) {
        res.status(400).json({ error: err.message });
        return;
      }
      if (err instanceof SyntaxError && (err.status === 400 || err.type === 'entity.parse.failed')) {
        res.status(400).json({ error: 'Invalid JSON payload.' });
        return;
      }
      console.error('Unhandled server error:', err);
      res.status(500).json({ error: 'An unexpected server error occurred.' });
    }
  );

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`KINBONI full-stack server running on http://0.0.0.0:${PORT}`);
  });

  const shutdown = () => {
    server.close(() => {
      pool.end().finally(() => process.exit(0));
    });
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer();
