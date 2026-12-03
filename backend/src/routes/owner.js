const router = require('express').Router();
const db = require('../db');
const { authenticate, allow } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

router.get('/dashboard', authenticate, allow('OWNER'), asyncHandler(async (req,res) => {
  const storeResult = await db.query(
    `SELECT id,name,email,address FROM stores WHERE owner_id=$1`, [req.user.id]);
  if (!storeResult.rowCount) return res.status(404).json({ message: 'No store is assigned to this owner' });
  const store = storeResult.rows[0];
  const stats = await db.query(
    `SELECT ROUND(AVG(r.score)::numeric,2) AS average_rating, COUNT(r.id)::int AS rating_count
     FROM ratings r WHERE r.store_id=$1`, [store.id]);
  const ratings = await db.query(
    `SELECT u.id AS user_id,u.name,u.email,r.score,r.updated_at
     FROM ratings r JOIN users u ON u.id=r.user_id
     WHERE r.store_id=$1 ORDER BY r.updated_at DESC`, [store.id]);
  res.json({ store, ...stats.rows[0], ratings: ratings.rows });
}));

module.exports = router;
