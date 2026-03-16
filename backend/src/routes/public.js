// Public Routes - Health check, online count, etc.

import fs from 'fs';
import path from 'path';

export default function setupPublicRoutes(app, db) {
  
  // Get online count (mock)
  app.get('/api/public/online', (req, res) => {
    const count = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
    res.json({ count: count + Math.floor(Math.random() * 50) });
  });

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Get OAuth/Server Configuration
  app.get('/api/config', (req, res) => {
    const PORT = process.env.PORT || 3001;
    
    // Load OAuth config
    const configPath = path.join(__dirname, '..', '..', 'config.json');
    let oauthConfig = {};
    if (fs.existsSync(configPath)) {
      try {
        oauthConfig = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
      } catch (e) {
        console.warn('Failed to parse config.json:', e);
      }
    }
    
    res.json({
      discordClientId: process.env.DISCORD_CLIENT_ID || oauthConfig.discordClientId || '',
      discordRedirectUri: process.env.DISCORD_REDIRECT_URI || oauthConfig.discordRedirectUri || `http://localhost:${PORT}/api/auth`,
      serverUrl: `http://localhost:${PORT}`
    });
  });

  // Update OAuth Configuration
  app.post('/api/config/oauth', (req, res) => {
    try {
      const { discordClientId, discordClientSecret, discordRedirectUri } = req.body;
      
      const configPath = path.join(__dirname, '..', '..', 'config.json');
      let existingConfig = {};
      
      if (fs.existsSync(configPath)) {
        try {
          existingConfig = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
        } catch (e) {
          console.warn('Failed to parse config.json:', e);
        }
      }
      
      const newConfig = {
        ...existingConfig,
        discordClientId: discordClientId || existingConfig.discordClientId || '',
        discordClientSecret: discordClientSecret || existingConfig.discordClientSecret || '',
        discordRedirectUri: discordRedirectUri || existingConfig.discordRedirectUri || ''
      };
      
      fs.writeFileSync(configPath, JSON.stringify(newConfig, null, 2));
      
      res.json({ success: true, message: 'OAuth configuration updated. Restart server to apply changes.' });
    } catch (error) {
      console.error('Config update error:', error);
      res.status(500).json({ error: 'Failed to update configuration' });
    }
  });

  // Get custom routing configuration
  app.get('/api/routing', (req, res) => {
    const PORT = process.env.PORT || 3001;
    const routingPath = path.join(__dirname, '..', '..', 'routing.json');
    let routingConfig = {
      auth: { url: `http://localhost:${PORT}/api/auth` },
      public: { url: `http://localhost:${PORT}/api/public` },
      account: { url: `http://localhost:${PORT}/api/auth/me` },
      oauth: { url: `http://localhost:${PORT}/api/auth` },
      leaderboards: { url: `http://localhost:${PORT}/api/leaderboard` },
      tournaments: { url: `http://localhost:${PORT}/api/tournaments` },
      rewards: { url: `http://localhost:${PORT}/api/rewards` }
    };
    
    if (fs.existsSync(routingPath)) {
      try {
        const customRouting = JSON.parse(fs.readFileSync(routingPath, 'utf-8'));
        routingConfig = { ...routingConfig, ...customRouting };
      } catch (e) {
        console.warn('Failed to parse routing.json:', e);
      }
    }
    
    res.json(routingConfig);
  });

  // Update custom routing configuration
  app.post('/api/routing', (req, res) => {
    try {
      const routingPath = path.join(__dirname, '..', '..', 'routing.json');
      const newRouting = req.body;
      
      fs.writeFileSync(routingPath, JSON.stringify(newRouting, null, 2));
      
      res.json({ success: true, message: 'Routing configuration updated.' });
    } catch (error) {
      console.error('Routing update error:', error);
      res.status(500).json({ error: 'Failed to update routing' });
    }
  });
}
