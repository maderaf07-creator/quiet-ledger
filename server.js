const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();
const pool = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT 1 AS ok');
    res.json({ db: 'connected', result: rows[0] });
  } catch (err) {
    res.status(500).json({ db: 'error', message: err.message });
  }
});

// Summary totals
app.get('/api/transactions/summary', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS total_income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS total_expense
      FROM transactions
    `);
    const income = Number(rows[0].total_income);
    const expense = Number(rows[0].total_expense);
    res.json({
      total_income: income,
      total_expense: expense,
      balance: income - expense,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// List all transactions
app.get('/api/transactions', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM transactions ORDER BY transaction_date DESC, id DESC'
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create transaction
app.post('/api/transactions', async (req, res) => {
  try {
    const { title, type, category, amount, transaction_date, notes } = req.body;
    if (!title || !['income', 'expense'].includes(type) || !category || amount == null || !transaction_date) {
      return res.status(400).json({ error: 'Missing or invalid required fields' });
    }
    const [result] = await pool.query(
      `INSERT INTO transactions (title, type, category, amount, transaction_date, notes)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [title, type, category, Number(amount), transaction_date, notes || null]
    );
    const [rows] = await pool.query('SELECT * FROM transactions WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Update transaction
app.put('/api/transactions/:id', async (req, res) => {
  try {
    const { title, type, category, amount, transaction_date, notes } = req.body;
    const [result] = await pool.query(
      `UPDATE transactions
       SET title = ?, type = ?, category = ?, amount = ?, transaction_date = ?, notes = ?
       WHERE id = ?`,
      [title, type, category, Number(amount), transaction_date, notes || null, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Transaction not found' });
    const [rows] = await pool.query('SELECT * FROM transactions WHERE id = ?', [req.params.id]);
    res.json(rows[0]);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete transaction
app.delete('/api/transactions/:id', async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM transactions WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Transaction not found' });
    res.json({ deleted: true, id: Number(req.params.id) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Serve static assets and Financial.html on root route (before app.listen)
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.static(__dirname));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'Financial.html'));
});

const port = process.env.PORT || 5000;
app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
