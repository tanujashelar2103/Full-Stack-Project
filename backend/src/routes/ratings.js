const router = require('express').Router();
const { body } = require('express-validator');
const db = require('../db');
const { authenticate, allow } = require('../middleware/auth');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/asyncHandler');

router.post('/', authenticate, allow('USER'), [
  body('storeId').isInt({ min: 1 }),
  body('score').isInt({ min: 1, max: 5 }),
  validate
], asyncHandler(async (req, res) => {
  const { storeId, score } = req.body;
  const result = await db.query(
    `INSERT INTO ratings(user_id,store_id,score) VALUES($1,$2,$3)
     ON CONFLICT(user_id,store_id) DO UPDATE SET score=EXCLUDED.score, updated_at=NOW()
     RETURNING id,store_id,score,updated_at`,
    [req.user.id, storeId, score]
  );
  res.json({ rating: result.rows[0] });
}));

module.exports = router;
