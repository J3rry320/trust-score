import express, { Express, Request, Response, NextFunction } from 'express';

function escapeHtml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}
import { analyze } from './index.js';
import { landingPageTemplate, generateReportHtml, generateSettingsPageHtml } from './reportTemplate.js';
import { isValidUrl } from './utils/urlValidator.js';
import { loadConfig, saveConfig } from './utils/config.js';

export function createApp(): Express {
  const app = express();
  app.use(express.json());

  app.use((req: Request, res: Response, next: NextFunction) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  // Restrict CORS on sensitive config endpoints
  app.use('/api/config', (req: Request, res: Response, next: NextFunction) => {
    res.header('Access-Control-Allow-Origin', '');
    next();
  });

  app.get('/health', (req: Request, res: Response) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.get('/', (req: Request, res: Response) => {
    res.send(landingPageTemplate);
  });

  app.get('/settings', (req: Request, res: Response) => {
    const config = loadConfig();
    res.send(generateSettingsPageHtml(config));
  });

  app.get('/api/config', (req: Request, res: Response) => {
    const config = loadConfig();
    if (config.apiKey) {
      config.apiKey = config.apiKey.substring(0, 5) + '...' + config.apiKey.slice(-4);
    }
    res.json(config);
  });

  app.post('/api/config', (req: Request, res: Response) => {
    try {
      saveConfig(req.body);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/analyze', async (req: Request, res: Response) => {
    const url = req.query.url as string;
    
    if (!url || !isValidUrl(url)) {
      res.status(400).json({ error: 'Please enter a valid website URL (e.g. example.com)' });
      return;
    }

    try {
      const result = await analyze(url.trim());
      res.json(result);
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: `Error analyzing URL: ${error.message}` });
    }
  });

  app.get('/report', async (req: Request, res: Response) => {
    const url = req.query.url as string;
    
    if (!url || !isValidUrl(url)) {
      res.status(400).send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <title>Invalid URL - TrustScore</title>
          <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap" rel="stylesheet">
          <style>
            body { font-family: 'Inter', sans-serif; background: #f8fafc; color: #0f172a; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; }
            .card { background: #ffffff; padding: 2.5rem; border-radius: 1rem; border: 1px solid #e2e8f0; text-align: center; max-width: 440px; box-shadow: 0 10px 25px rgba(0,0,0,0.05); }
            h2 { color: #dc2626; margin-top: 0; }
            p { color: #64748b; margin-bottom: 1.5rem; }
            a { display: inline-block; padding: 0.75rem 1.5rem; background: #2563eb; color: #fff; text-decoration: none; border-radius: 0.5rem; font-weight: 600; }
          </style>
        </head>
        <body>
          <div class="card">
            <h2>Invalid Website URL</h2>
            <p>The provided URL "${escapeHtml(url || '')}" is invalid. Please enter a legitimate domain (e.g. <code>example.com</code>).</p>
            <a href="/">← Go Back & Try Again</a>
          </div>
        </body>
        </html>
      `);
      return;
    }

    try {
      const targetUrl = url.trim();
      const result = await analyze(targetUrl);
      const html = generateReportHtml(result, targetUrl);
      
      res.send(html);
    } catch (error: any) {
      console.error(error);
      res.status(500).send(`Error analyzing URL: ${error.message}`);
    }
  });

  return app;
}

export function startServer(port: number = 3000) {
  const app = createApp();
  const server = app.listen(port, () => {
    console.log(`\n🚀 Web Dashboard running at http://localhost:${port}\n`);
  });
  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`\n❌ Port ${port} is already in use. Try a different port with -p <port>.\n`);
    } else {
      console.error(`\n❌ Server error: ${err.message}\n`);
    }
    process.exit(1);
  });
}
