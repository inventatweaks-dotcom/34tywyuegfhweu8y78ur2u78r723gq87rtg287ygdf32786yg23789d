// Leaderboard Routes - Player rankings and scores

export default function setupLeaderboardRoutes(app, db, authenticateToken) {
  
  // Get global leaderboard
  app.get('/api/leaderboard', (req, res) => {
    const { season = '1', page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;
    
    const leaders = db.prepare(`
      SELECT * FROM leaderboard 
      WHERE season = ?
      ORDER BY score DESC, wins DESC
      LIMIT ? OFFSET ?
    `).all(season, parseInt(limit), offset);
    
    const total = db.prepare('SELECT COUNT(*) as count FROM leaderboard WHERE season = ?').get(season).count;
    
    res.json({
      entries: leaders,
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / limit)
    });
  });

  // Get user's rank
  app.get('/api/leaderboard/rank/:userId', authenticateToken, (req, res) => {
    const { season = '1' } = req.query;
    const userId = req.params.userId;
    
    const userRank = db.prepare(`
      SELECT 
        (SELECT COUNT(*) FROM leaderboard WHERE season = ? AND score > (SELECT score FROM leaderboard WHERE userId = ? AND season = ?)) + 1 as rank
    `).get(season, userId, season);
    
    const userEntry = db.prepare('SELECT * FROM leaderboard WHERE userId = ? AND season = ?').get(userId, season);
    
    res.json({ ...userRank, ...userEntry });
  });

  // Update score (for game integration)
  app.post('/api/leaderboard/update', authenticateToken, (req, res) => {
    try {
      const { score, wins, kills, gamesPlayed } = req.body;
      const userId = req.user.id;
      const username = req.user.username;
      
      const current = db.prepare('SELECT * FROM leaderboard WHERE userId = ?').get(userId);
      if (!current) {
        return res.status(404).json({ error: 'Leaderboard entry not found' });
      }
      
      const newWins = (current.wins || 0) + (wins || 0);
      const newKills = (current.kills || 0) + (kills || 0);
      const newGamesPlayed = (current.gamesPlayed || 0) + (gamesPlayed || 0);
      const newScore = (current.score || 0) + (score || 0);
      const newKd = newGamesPlayed > 0 ? (newKills / newGamesPlayed) : 0;
      const newWinRate = newGamesPlayed > 0 ? (newWins / newGamesPlayed * 100) : 0;
      
      db.prepare(`
        UPDATE leaderboard SET
          score = ?,
          wins = ?,
          kills = ?,
          gamesPlayed = ?,
          kd = ?,
          winRate = ?,
          updatedAt = CURRENT_TIMESTAMP
        WHERE userId = ?
      `).run(newScore, newWins, newKills, newGamesPlayed, newKd.toFixed(2), newWinRate.toFixed(2), userId);
      
      const updated = db.prepare('SELECT * FROM leaderboard WHERE userId = ?').get(userId);
      res.json(updated);
    } catch (error) {
      console.error('Leaderboard update error:', error);
      res.status(500).json({ error: 'Update failed' });
    }
  });

  // Reset leaderboard (admin)
  app.post('/api/leaderboard/reset', authenticateToken, (req, res) => {
    try {
      const { season } = req.body;
      
      db.prepare(`
        UPDATE leaderboard SET score = 0, wins = 0, kills = 0, gamesPlayed = 0, kd = 0, winRate = 0, season = ?
        WHERE season = ?
      `).run(season, season);
      
      res.json({ success: true, message: `Leaderboard reset for season ${season}` });
    } catch (error) {
      console.error('Leaderboard reset error:', error);
      res.status(500).json({ error: 'Reset failed' });
    }
  });
}
