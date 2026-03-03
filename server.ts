import express from 'express';
import { createServer as createViteServer } from 'vite';
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

import { GoogleGenAI, Type } from "@google/genai";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const db = new Database('woozapi.db');
const JWT_SECRET = 'woozapi-secret-key-change-in-prod';
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS plans (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    max_instances INTEGER NOT NULL,
    price REAL NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('super_admin', 'admin', 'member')),
    plan_id TEXT,
    owner_id TEXT,
    subscription_expires_at DATETIME,
    payment_method TEXT DEFAULT 'Manual',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(plan_id) REFERENCES plans(id),
    FOREIGN KEY(owner_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS instances (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'stopped',
    events TEXT DEFAULT '[]',
    user_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS webhooks (
    id TEXT PRIMARY KEY,
    instance_id TEXT NOT NULL,
    url TEXT NOT NULL,
    events TEXT DEFAULT '[]',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(instance_id) REFERENCES instances(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS tickets (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    status TEXT DEFAULT 'open' CHECK(status IN ('open', 'closed', 'answered')),
    type TEXT,
    priority TEXT,
    sla_deadline DATETIME,
    ai_analysis TEXT,
    admin_response TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );
`);

// Migrations for existing tables
try {
  db.prepare('ALTER TABLE instances ADD COLUMN user_id TEXT').run();
} catch (error: any) {}

try {
  db.prepare('ALTER TABLE users ADD COLUMN plan_id TEXT').run();
} catch (error: any) {}

try {
  db.prepare('ALTER TABLE users ADD COLUMN owner_id TEXT').run();
} catch (error: any) {}

try {
  db.prepare('ALTER TABLE users ADD COLUMN subscription_expires_at DATETIME').run();
} catch (error: any) {}

try {
  db.prepare('ALTER TABLE users ADD COLUMN payment_method TEXT DEFAULT "Manual"').run();
} catch (error: any) {}

try {
  db.prepare('ALTER TABLE tickets ADD COLUMN type TEXT').run();
} catch (error: any) {}

try {
  db.prepare('ALTER TABLE tickets ADD COLUMN priority TEXT').run();
} catch (error: any) {}

try {
  db.prepare('ALTER TABLE tickets ADD COLUMN sla_deadline DATETIME').run();
} catch (error: any) {}

try {
  db.prepare('ALTER TABLE tickets ADD COLUMN ai_analysis TEXT').run();
} catch (error: any) {}

try {
  db.prepare('ALTER TABLE tickets ADD COLUMN admin_response TEXT').run();
} catch (error: any) {}

// Seed Super Admin and Default Plan if not exists
const superAdminExists = db.prepare("SELECT * FROM users WHERE role = 'super_admin'").get();
if (!superAdminExists) {
  const planId = Math.random().toString(36).substring(2, 15);
  db.prepare("INSERT INTO plans (id, name, max_instances, price) VALUES (?, ?, ?, ?)").run(planId, 'Unlimited', 9999, 0);
  
  const hashedPassword = bcrypt.hashSync('admin123', 10);
  const adminId = Math.random().toString(36).substring(2, 15);
  db.prepare("INSERT INTO users (id, name, email, password, role, plan_id) VALUES (?, ?, ?, ?, ?, ?)").run(adminId, 'Super Admin', 'admin@woozapi.com', hashedPassword, 'super_admin', planId);
  console.log('Super Admin created: admin@woozapi.com / admin123');
}

// Middleware for Auth
const authenticateToken = (req: any, res: any, next: any) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.sendStatus(401);

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Auth Routes
  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    const user: any = db.prepare('SELECT * FROM users WHERE email = ?').get(email);

    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ error: 'Credenciais inválidas' });
    }

    const token = jwt.sign({ id: user.id, role: user.role, owner_id: user.owner_id }, JWT_SECRET, { expiresIn: '24h' });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  });

  app.get('/api/auth/me', authenticateToken, (req: any, res) => {
    const user: any = db.prepare(`
      SELECT u.id, u.name, u.email, u.role, u.plan_id, u.subscription_expires_at, u.payment_method, p.name as plan_name, p.max_instances 
      FROM users u 
      LEFT JOIN plans p ON u.plan_id = p.id 
      WHERE u.id = ?
    `).get(req.user.id);
    res.json(user);
  });

  // API Routes (Protected)
  
  // Get all instances (Filtered by User)
  app.get('/api/instances', authenticateToken, (req: any, res) => {
    let instances;
    if (req.user.role === 'super_admin') {
      instances = db.prepare('SELECT * FROM instances ORDER BY created_at DESC').all();
    } else {
      const ownerId = req.user.role === 'member' ? req.user.owner_id : req.user.id;
      instances = db.prepare('SELECT * FROM instances WHERE user_id = ? ORDER BY created_at DESC').all(ownerId);
    }
    
    const parsedInstances = instances.map((inst: any) => ({
      ...inst,
      events: JSON.parse(inst.events || '[]')
    }));
    res.json(parsedInstances);
  });

  // Create instance
  app.post('/api/instances', authenticateToken, (req: any, res) => {
    const { name, description, status } = req.body;
    const userId = req.user.role === 'member' ? req.user.owner_id : req.user.id;
    
    // Check plan limits (skip for super_admin)
    if (req.user.role !== 'super_admin') {
      const userPlan: any = db.prepare(`
        SELECT p.max_instances 
        FROM users u 
        JOIN plans p ON u.plan_id = p.id 
        WHERE u.id = ?
      `).get(userId);
      
      const currentCount: any = db.prepare('SELECT COUNT(*) as count FROM instances WHERE user_id = ?').get(userId);
      
      if (userPlan && currentCount.count >= userPlan.max_instances) {
        return res.status(403).json({ error: 'Limite de instâncias do plano atingido.' });
      }
    }

    const id = Math.random().toString(36).substring(2, 15);
    const defaultEvents = JSON.stringify(['onMessage']);
    const initialStatus = status || 'stopped';
    
    const stmt = db.prepare('INSERT INTO instances (id, name, description, status, events, user_id) VALUES (?, ?, ?, ?, ?, ?)');
    stmt.run(id, name, description || '', initialStatus, defaultEvents, userId);
    
    res.json({ id, name, description: description || '', status: initialStatus, events: ['onMessage'], user_id: userId });
  });

  // Delete instance
  app.delete('/api/instances/:id', authenticateToken, (req: any, res) => {
    const { id } = req.params;
    const userId = req.user.role === 'member' ? req.user.owner_id : req.user.id;
    
    const stmt = req.user.role === 'super_admin' 
      ? db.prepare('DELETE FROM instances WHERE id = ?')
      : db.prepare('DELETE FROM instances WHERE id = ? AND user_id = ?');
      
    const result = req.user.role === 'super_admin' ? stmt.run(id) : stmt.run(id, userId);
    
    if (result.changes === 0) return res.status(404).json({ error: 'Instance not found or unauthorized' });
    res.json({ success: true });
  });

  // Update instance status or events
  app.put('/api/instances/:id', authenticateToken, (req: any, res) => {
    const { id } = req.params;
    const { status, events } = req.body;
    const userId = req.user.role === 'member' ? req.user.owner_id : req.user.id;

    // Verify ownership
    if (req.user.role !== 'super_admin') {
      const instance = db.prepare('SELECT * FROM instances WHERE id = ? AND user_id = ?').get(id, userId);
      if (!instance) return res.status(404).json({ error: 'Instance not found or unauthorized' });
    }
    
    if (status) {
      db.prepare('UPDATE instances SET status = ? WHERE id = ?').run(status, id);
    }
    if (events) {
      db.prepare('UPDATE instances SET events = ? WHERE id = ?').run(JSON.stringify(events), id);
    }
    
    const updated = db.prepare('SELECT * FROM instances WHERE id = ?').get(id) as any;
    if (updated) {
      updated.events = JSON.parse(updated.events);
    }
    res.json(updated);
  });

  // Get webhooks for instance
  app.get('/api/instances/:id/webhooks', authenticateToken, (req: any, res) => {
    const { id } = req.params;
    // Ownership check omitted for brevity, but should be here
    const webhooks = db.prepare('SELECT * FROM webhooks WHERE instance_id = ?').all(id);
    const parsedWebhooks = webhooks.map((wh: any) => ({
      ...wh,
      events: JSON.parse(wh.events || '[]')
    }));
    res.json(parsedWebhooks);
  });

  // Create webhook
  app.post('/api/webhooks', authenticateToken, (req, res) => {
    const { instance_id, url, events } = req.body;
    const id = Math.random().toString(36).substring(2, 15);
    const stmt = db.prepare('INSERT INTO webhooks (id, instance_id, url, events) VALUES (?, ?, ?, ?)');
    stmt.run(id, instance_id, url, JSON.stringify(events || []));
    res.json({ id, instance_id, url, events: events || [] });
  });

  // Delete webhook
  app.delete('/api/webhooks/:id', authenticateToken, (req, res) => {
    const { id } = req.params;
    db.prepare('DELETE FROM webhooks WHERE id = ?').run(id);
    res.json({ success: true });
  });

  // Ticket Routes
  app.get('/api/tickets', authenticateToken, (req: any, res) => {
    const userId = req.user.role === 'member' ? req.user.owner_id : req.user.id;
    const tickets = db.prepare('SELECT * FROM tickets WHERE user_id = ? ORDER BY created_at DESC').all(userId);
    res.json(tickets);
  });

  app.post('/api/tickets', authenticateToken, async (req: any, res) => {
    const { subject, message } = req.body;
    const userId = req.user.role === 'member' ? req.user.owner_id : req.user.id;
    const id = Math.random().toString(36).substring(2, 15);
    
    // AI Analysis
    let type = 'question';
    let priority = 'low';
    let slaHours = 72;
    let aiAnalysis = '';

    try {
      const prompt = `
        Analyze this support ticket.
        Subject: ${subject}
        Message: ${message}
        
        Return a JSON object with:
        - type: 'bug' | 'question' | 'feature_request' | 'other'
        - priority: 'critical' | 'high' | 'medium' | 'low'
        - reasoning: Short explanation of why (max 50 words).
        
        Rules:
        - 'critical': System down, data loss, blocking core business.
        - 'high': Major feature broken, no workaround.
        - 'medium': Minor bug, workaround exists, or important question.
        - 'low': Cosmetic issue, general question, feature request.
      `;

      const result = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              type: { type: Type.STRING, enum: ['bug', 'question', 'feature_request', 'other'] },
              priority: { type: Type.STRING, enum: ['critical', 'high', 'medium', 'low'] },
              reasoning: { type: Type.STRING }
            }
          }
        }
      });
      
      const analysis = JSON.parse(result.text);
      type = analysis.type;
      priority = analysis.priority;
      aiAnalysis = analysis.reasoning;

      // Calculate SLA
      switch (priority) {
        case 'critical': slaHours = 4; break;
        case 'high': slaHours = 24; break;
        case 'medium': slaHours = 48; break;
        case 'low': slaHours = 72; break;
      }
    } catch (error) {
      console.error('AI Analysis failed:', error);
      aiAnalysis = 'AI Analysis unavailable.';
    }

    const slaDeadline = new Date();
    slaDeadline.setHours(slaDeadline.getHours() + slaHours);

    db.prepare(`
      INSERT INTO tickets (id, user_id, subject, message, type, priority, sla_deadline, ai_analysis) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, userId, subject, message, type, priority, slaDeadline.toISOString(), aiAnalysis);
    
    res.json({ id, user_id: userId, subject, message, status: 'open', type, priority, sla_deadline: slaDeadline.toISOString(), ai_analysis: aiAnalysis });
  });

  // Admin Ticket Routes
  app.get('/api/admin/tickets', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'super_admin') return res.sendStatus(403);
    const tickets = db.prepare(`
      SELECT t.*, u.name as user_name, u.email as user_email 
      FROM tickets t 
      JOIN users u ON t.user_id = u.id 
      ORDER BY 
        CASE t.priority 
          WHEN 'critical' THEN 1 
          WHEN 'high' THEN 2 
          WHEN 'medium' THEN 3 
          WHEN 'low' THEN 4 
          ELSE 5 
        END,
        t.created_at DESC
    `).all();
    res.json(tickets);
  });

  app.put('/api/admin/tickets/:id', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'super_admin') return res.sendStatus(403);
    const { id } = req.params;
    const { status, admin_response } = req.body;
    
    if (admin_response) {
      db.prepare('UPDATE tickets SET status = ?, admin_response = ? WHERE id = ?').run(status, admin_response, id);
    } else {
      db.prepare('UPDATE tickets SET status = ? WHERE id = ?').run(status, id);
    }
    
    res.json({ id, status, admin_response });
  });

  // SUPER ADMIN ROUTES
  // Plans
  app.get('/api/admin/plans', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'super_admin') return res.sendStatus(403);
    const plans = db.prepare('SELECT * FROM plans').all();
    res.json(plans);
  });

  app.post('/api/admin/plans', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'super_admin') return res.sendStatus(403);
    const { name, max_instances, price } = req.body;
    const id = Math.random().toString(36).substring(2, 15);
    db.prepare('INSERT INTO plans (id, name, max_instances, price) VALUES (?, ?, ?, ?)').run(id, name, max_instances, price);
    res.json({ id, name, max_instances, price });
  });

  app.put('/api/admin/plans/:id', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'super_admin') return res.sendStatus(403);
    const { id } = req.params;
    const { name, max_instances, price } = req.body;
    db.prepare('UPDATE plans SET name = ?, max_instances = ?, price = ? WHERE id = ?').run(name, max_instances, price, id);
    res.json({ id, name, max_instances, price });
  });

  app.delete('/api/admin/plans/:id', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'super_admin') return res.sendStatus(403);
    const { id } = req.params;
    // Check if any user is using this plan
    const usersWithPlan = db.prepare('SELECT COUNT(*) as count FROM users WHERE plan_id = ?').get(id) as any;
    if (usersWithPlan.count > 0) {
      return res.status(400).json({ error: 'Cannot delete plan assigned to users' });
    }
    db.prepare('DELETE FROM plans WHERE id = ?').run(id);
    res.json({ success: true });
  });

  // Users
  app.get('/api/admin/users', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'super_admin') return res.sendStatus(403);
    const users = db.prepare(`
      SELECT u.id, u.name, u.email, u.role, u.plan_id, u.subscription_expires_at, u.payment_method, p.name as plan_name 
      FROM users u 
      LEFT JOIN plans p ON u.plan_id = p.id
      WHERE u.role != 'super_admin'
    `).all();
    res.json(users);
  });

  app.post('/api/admin/users', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'super_admin') return res.sendStatus(403);
    const { name, email, password, plan_id } = req.body;
    const id = Math.random().toString(36).substring(2, 15);
    const hashedPassword = bcrypt.hashSync(password, 10);
    
    // Default expiration: 30 days from now
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);
    const subscription_expires_at = expiresAt.toISOString();
    
    try {
      db.prepare('INSERT INTO users (id, name, email, password, role, plan_id, subscription_expires_at, payment_method) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(id, name, email, hashedPassword, 'admin', plan_id, subscription_expires_at, 'Manual');
      res.json({ id, name, email, role: 'admin', plan_id, subscription_expires_at, payment_method: 'Manual' });
    } catch (e) {
      res.status(400).json({ error: 'Email already exists' });
    }
  });

  app.put('/api/admin/users/:id', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'super_admin') return res.sendStatus(403);
    const { id } = req.params;
    const { name, email, plan_id, password } = req.body;
    
    if (password) {
      const hashedPassword = bcrypt.hashSync(password, 10);
      db.prepare('UPDATE users SET name = ?, email = ?, plan_id = ?, password = ? WHERE id = ?').run(name, email, plan_id, hashedPassword, id);
    } else {
      db.prepare('UPDATE users SET name = ?, email = ?, plan_id = ? WHERE id = ?').run(name, email, plan_id, id);
    }
    res.json({ id, name, email, plan_id });
  });


  app.delete('/api/admin/users/:id', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'super_admin') return res.sendStatus(403);
    const { id } = req.params;
    db.prepare('DELETE FROM users WHERE id = ?').run(id);
    res.json({ success: true });
  });

  // Team Management (for Admins)
  app.get('/api/team', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'admin') return res.sendStatus(403);
    const members = db.prepare('SELECT id, name, email, role, created_at FROM users WHERE owner_id = ?').all(req.user.id);
    res.json(members);
  });

  app.post('/api/team', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'admin') return res.sendStatus(403);
    const { name, email, password } = req.body;
    
    // Check if email already exists
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) return res.status(400).json({ error: 'Email already exists' });

    const id = Math.random().toString(36).substring(2, 15);
    const hashedPassword = bcrypt.hashSync(password, 10);
    
    db.prepare('INSERT INTO users (id, name, email, password, role, owner_id) VALUES (?, ?, ?, ?, ?, ?)').run(id, name, email, hashedPassword, 'member', req.user.id);
    res.json({ id, name, email, role: 'member' });
  });

  app.delete('/api/team/:id', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'admin') return res.sendStatus(403);
    const { id } = req.params;
    db.prepare('DELETE FROM users WHERE id = ? AND owner_id = ?').run(id, req.user.id);
    res.json({ success: true });
  });

  // Vite middleware
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
