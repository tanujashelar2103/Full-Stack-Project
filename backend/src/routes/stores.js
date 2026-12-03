const router = require('express').Router();
const db = require('../db');
const { authenticate } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

router.get('/', authenticate, asyncHandler(async (req, res) => {
  const search = (req.query.search || '').trim();
  const values = [`%${search}%`, req.user.id];
  const result = await db.query(`
    SELECT s.id,s.name,s.email,s.address,
      ROUND(AVG(r.score)::numeric,2) AS overall_rating,
      MAX(CASE WHEN r.user_id=$2 THEN r.score END) AS user_rating
    FROM stores s LEFT JOIN ratings r ON r.store_id=s.id
    WHERE s.name ILIKE $1 OR s.address ILIKE $1
    GROUP BY s.id ORDER BY s.name ASC`, values);
  res.json({ stores: result.rows });
}));

module.exports = router;
