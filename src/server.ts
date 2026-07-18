import express from 'express';
import { analyze } from './index.js';
import { landingPageTemplate, generateReportHtml, generateSettingsPageHtml } from './reportTemplate.js';
import { isValidUrl } from './utils/urlValidator.js';
import { loadConfig, saveConfig } from './utils/config.js';

export function startServer(port: number = 3000) {
  const app = express();
  app.use(express.json());

  app.get('/', (req, res) => {
    res.send(landingPageTemplate);
  });

  app.get('/settings', (req, res) => {
    const config = loadConfig();
    res.send(generateSettingsPageHtml(config));
  });

  app.get('/api/config', (req, res) => {
    res.json(loadConfig());
  });

  app.post('/api/config', (req, res) => {
    try {
      saveConfig(req.body);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // JSON endpoint for potential AJAX integration
  app.get('/api/analyze', async (req, res) => {
    const url = req.query.url as string;
    
    if (!url || !isValidUrl(url)) {
      res.status(400).json({ error: 'Please enter a valid website URL (e.g. example.com)' });
      return;
    }

    try {
      let targetUrl = url.trim();
      if (!/^https?:\/\//i.test(targetUrl)) {
        targetUrl = `https://${targetUrl}`;
      }

      const result = await analyze(targetUrl);
      res.json(result);
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: `Error analyzing URL: ${error.message}` });
    }
  });

  app.get('/report', async (req, res) => {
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
            <p>The provided URL "${url || ''}" is invalid. Please enter a legitimate domain (e.g. <code>example.com</code>).</p>
            <a href="/">← Go Back & Try Again</a>
          </div>
        </body>
        </html>
      `);
      return;
    }

    try {
      let targetUrl = url.trim();
      if (!/^https?:\/\//i.test(targetUrl)) {
        targetUrl = `https://${targetUrl}`;
      }

      const result = await analyze(targetUrl);
      const html = generateReportHtml(result, targetUrl);
      
      res.send(html);
    } catch (error: any) {
      console.error(error);
      res.status(500).send(`Error analyzing URL: ${error.message}`);
    }
  });

  app.listen(port, () => {
    console.log(`\n🚀 Web Dashboard running at http://localhost:${port}\n`);
  });
}
