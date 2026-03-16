// Project Inventa Backend - Main Entry Point
// Domain: inventaservices.xyz

import express from 'express';
import cors from 'cors';
import Database from 'better-sqlite3';
import jwt from 'jsonwebtoken';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

// Import routes
import { authRoutes, leaderboardRoutes, publicRoutes } from './routes/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

// Initialize Database
const db = new Database(path.join(__dirname, '..', 'data.db'));

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    displayName TEXT,
    avatar TEXT,
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS leaderboard (
    id TEXT PRIMARY KEY,
    userId TEXT NOT NULL,
    username TEXT NOT NULL,
    displayName TEXT,
    avatar TEXT,
    score INTEGER DEFAULT 0,
    wins INTEGER DEFAULT 0,
    kills INTEGER DEFAULT 0,
    gamesPlayed INTEGER DEFAULT 0,
    kd REAL DEFAULT 0,
    winRate REAL DEFAULT 0,
    season TEXT DEFAULT '1',
    updatedAt TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (userId) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS auth_tokens (
    id TEXT PRIMARY KEY,
    userId TEXT NOT NULL,
    token TEXT NOT NULL,
    expiresAt TEXT NOT NULL,
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (userId) REFERENCES users(id)
  );
`);

// Middleware
app.use(cors({
  origin: ['http://localhost:1420', 'http://localhost:5173', 'http://localhost:1421'],
  credentials: true
}));
app.use(express.json());

// JWT Secret (load from config or use default)
const loadConfig = () => {
  const configPath = path.join(__dirname, '..', 'config.json');
  let config = {};
  if (fs.existsSync(configPath)) {
    try {
      config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
    } catch (e) {
      console.warn('Failed to parse config.json:', e);
    }
  }
  return {
    jwtSecret: process.env.JWT_SECRET || config.jwtSecret || 'project-inventa-secret-key-change-in-production'
  };
};

const config = loadConfig();

// Export authenticateToken for use in routes
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }
  
  jwt.verify(token, config.jwtSecret, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid token' });
    }
    req.user = user;
    next();
  });
};

// ==================== SETUP ROUTES ====================

// Auth routes (register, login, oauth, profile)
authRoutes(app, db);

// Leaderboard routes ( rankings, scores)
leaderboardRoutes(app, db, authenticateToken);

// Public routes (health, config, routing)
publicRoutes(app, db);

// ==================== START SERVER ====================

app.listen(PORT, () => {
  console.log(`🚀 Project Inventa Backend running on http://localhost:${PORT}`);
  console.log(`🌐 Your domain: inventaservices.xyz`);
  console.log(`📊 Database initialized at ${path.join(__dirname, '..', 'data.db')}`);
  console.log(`\n📝 API Endpoints:`);
  console.log(`   - Auth:     http://localhost:${PORT}/api/auth`);
  console.log(`   - Leaderboard: http://localhost:${PORT}/api/leaderboard`);
  console.log(`   - Config:   http://localhost:${PORT}/api/config`);
  console.log(`   - Routing:  http://localhost:${PORT}/api/routing`);
  console.log(`   - Health:   http://localhost:${PORT}/api/health`);
});
