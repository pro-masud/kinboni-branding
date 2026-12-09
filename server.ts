import fs from 'fs';
import path from 'path';
import express from 'express';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { eq } from 'drizzle-orm';
import { db } from './src/db/index.ts';
import { categories, products } from './src/db/schema.ts';
import storefrontRouter from './src/server/routes/storefront.ts';
import accountRouter from './src/server/routes/account.ts';
import adminRouter from './src/server/routes/admin.ts';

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

  // Serve public assets and uploaded product images
  app.use('/uploads', express.static(path.resolve(process.cwd(), 'public', 'uploads')));
  app.use('/assets', express.static(path.resolve(process.cwd(), 'public', 'assets')));

  // Healthcheck
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'kinboni-api' });
  });

  // Mount REST API routers
  app.use('/api', storefrontRouter);
  app.use('/api', accountRouter);
  app.use('/api', adminRouter);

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
        .map((u) => `  <url><loc>${baseUrl}${u}</loc></url>`)
        .join('\n')}\n</urlset>`;
      res.type('application/xml').send(xml);
    } catch (error) {
      console.error('GET /sitemap.xml failed:', error);
      res.status(500).send('Unable to generate sitemap.');
    }
  });

  // Frontend Vite Dev Middleware or Production Static Assets
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build artifacts not found. Run npm run build.');
      }
    });
  }

  // Centralized error handler (never leaks raw DB/stack errors to clients)
  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('Unhandled server error:', err);
    res.status(500).json({ error: 'An unexpected server error occurred.' });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KINBONI full-stack server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
