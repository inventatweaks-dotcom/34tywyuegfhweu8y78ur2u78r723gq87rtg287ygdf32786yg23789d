// Auth Routes - Authentication and user management
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import path from 'path';

const JWT_SECRET = process.env.JWT_SECRET || 'project-inventa-secret-key-change-in-production';

// Load OAuth config
const loadOAuthConfig = () => {
  const configPath = path.join(__dirname, '..', '..', 'config.json');
  let fileConfig = {};
  if (fs.existsSync(configPath)) {
    try {
      fileConfig = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
    } catch (e) {
      console.warn('Failed to parse config.json:', e);
    }
  }
  return {
    clientId: process.env.DISCORD_CLIENT_ID || fileConfig.discordClientId || '',
    clientSecret: process.env.DISCORD_CLIENT_SECRET || fileConfig.discordClientSecret || '',
    redirectUri: process.env.DISCORD_REDIRECT_URI || fileConfig.discordRedirectUri || 'http://localhost:3001/api/auth'
  };
};

export default function setupAuthRoutes(app, db) {
  const oauthConfig = loadOAuthConfig();
  const DISCORD_CLIENT_ID = oauthConfig.clientId;
  const DISCORD_CLIENT_SECRET = oauthConfig.clientSecret;
  const DISCORD_REDIRECT_URI = oauthConfig.redirectUri;

  // Middleware
  const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }
    
    jwt.verify(token, JWT_SECRET, (err, user) => {
      if (err) {
        return res.status(403).json({ error: 'Invalid token' });
      }
      req.user = user;
      next();
    });
  };

  // Register
  app.post('/api/auth/register', async (req, res) => {
    try {
      const { username, email, password, displayName } = req.body;
      
      if (!username || !email || !password) {
        return res.status(400).json({ error: 'Missing required fields' });
      }
      
      const existingUser = db.prepare('SELECT id FROM users WHERE username = ? OR email = ?').get(username, email);
      if (existingUser) {
        return res.status(400).json({ error: 'User already exists' });
      }
      
      const hashedPassword = await bcrypt.hash(password, 10);
      const userId = uuidv4();
      
      db.prepare(`
        INSERT INTO users (id, username, email, password, displayName, avatar)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(userId, username, email, hashedPassword, displayName || username, `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`);
      
      db.prepare(`
        INSERT INTO leaderboard (id, userId, username, displayName, avatar)
        VALUES (?, ?, ?, ?, ?)
      `).run(uuidv4(), userId, username, displayName || username, `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`);
      
      const token = jwt.sign({ id: userId, username }, JWT_SECRET, { expiresIn: '7d' });
      
      res.json({
        token,
        user: { id: userId, username, email, displayName: displayName || username }
      });
    } catch (error) {
      console.error('Register error:', error);
      res.status(500).json({ error: 'Registration failed' });
    }
  });

  // Login
  app.post('/api/auth/login', async (req, res) => {
    try {
      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ error: 'Missing credentials' });
      }
      
      const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
      if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }
      
      const validPassword = await bcrypt.compare(password, user.password);
      if (!validPassword) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }
      
      const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '7d' });
      
      res.json({
        token,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          displayName: user.displayName,
          avatar: user.avatar
        }
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ error: 'Login failed' });
    }
  });

  // Discord OAuth
  app.all('/api/auth', async (req, res) => {
    try {
      const code = req.query.code || req.body.code;
      
      if (!code) {
        return res.status(400).json({ error: 'No code provided' });
      }
      
      // Exchange code for access token
      const tokenResponse = await fetch('https://discord.com/api/oauth2/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          client_id: DISCORD_CLIENT_ID,
          client_secret: DISCORD_CLIENT_SECRET,
          grant_type: 'authorization_code',
          code,
          redirect_uri: DISCORD_REDIRECT_URI,
        }),
      });
      
      const tokenData = await tokenResponse.json();
      
      if (!tokenResponse.ok) {
        console.error('Discord token exchange error:', tokenData);
        return res.status(400).json({ error: 'Failed to exchange code' });
      }
      
      // Get user info from Discord
      const userResponse = await fetch('https://discord.com/api/users/@me', {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
        },
      });
      
      const discordUser = await userResponse.json();
      
      if (!userResponse.ok) {
        console.error('Discord user fetch error:', discordUser);
        return res.status(400).json({ error: 'Failed to get user info' });
      }
      
      // Check if user exists or create new one
      let user = db.prepare('SELECT * FROM users WHERE email = ?').get(discordUser.email);
      
      if (!user) {
        const userId = uuidv4();
        const username = discordUser.username + '#' + discordUser.discriminator;
        
        db.prepare(`
          INSERT INTO users (id, username, email, password, displayName, avatar)
          VALUES (?, ?, ?, ?, ?, ?)
        `).run(userId, username, discordUser.email, 'discord-oauth', discordUser.global_name || discordUser.username, `https://cdn.discordapp.com/avatars/${discordUser.id}/${discordUser.avatar}.png`);
        
        db.prepare(`
          INSERT INTO leaderboard (id, userId, username, displayName, avatar)
          VALUES (?, ?, ?, ?, ?)
        `).run(uuidv4(), userId, username, discordUser.global_name || discordUser.username, `https://cdn.discordapp.com/avatars/${discordUser.id}/${discordUser.avatar}.png`);
        
        user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
      }
      
      const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '7d' });
      
      res.json({
        token,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          displayName: user.displayName,
          avatar: user.avatar
        }
      });
    } catch (error) {
      console.error('Discord OAuth error:', error);
      res.status(500).json({ error: 'OAuth failed' });
    }
  });

  // Get current user
  app.get('/api/auth/me', authenticateToken, (req, res) => {
    const user = db.prepare('SELECT id, username, email, displayName, avatar, createdAt FROM users WHERE id = ?').get(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(user);
  });

  // Update profile
  app.put('/api/auth/profile', authenticateToken, async (req, res) => {
    try {
      const { displayName, avatar } = req.body;
      
      db.prepare(`
        UPDATE users SET displayName = COALESCE(?, displayName), avatar = COALESCE(?, avatar)
        WHERE id = ?
      `).run(displayName, avatar, req.user.id);
      
      db.prepare(`
        UPDATE leaderboard SET displayName = COALESCE(?, displayName), avatar = COALESCE(?, avatar)
        WHERE userId = ?
      `).run(displayName, avatar, req.user.id);
      
      const user = db.prepare('SELECT id, username, email, displayName, avatar FROM users WHERE id = ?').get(req.user.id);
      res.json(user);
    } catch (error) {
      console.error('Profile update error:', error);
      res.status(500).json({ error: 'Update failed' });
    }
  });

  return { authenticateToken };
}
