const router = require('express').Router();
const { body, param } = require('express-validator');
const bcrypt = require('bcryptjs');
const db = require('../db');
const { authenticate, allow } = require('../middleware/auth');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/asyncHandler');

router.use(authenticate, allow('ADMIN'));

router.get('/stats', asyncHandler(async (req,res) => {
  const result = await db.query(`SELECT
    (SELECT COUNT(*) FROM users)::int AS total_users,
    (SELECT COUNT(*) FROM stores)::int AS total_stores,
    (SELECT COUNT(*) FROM ratings)::int AS total_ratings`);
  res.json(result.rows[0]);
}));

router.get('/stores', asyncHandler(async (req,res) => {
  const q = `%${(req.query.search || '').trim()}%`;
  const sortMap = { name: 's.name', email: 's.email', address: 's.address', rating: 'average_rating' };
  const sort = sortMap[req.query.sort] || 's.name';
  const direction = req.query.order === 'desc' ? 'DESC' : 'ASC';
  const result = await db.query(`
    SELECT s.id,s.name,s.email,s.address,ROUND(AVG(r.score)::numeric,2) AS average_rating
    FROM stores s LEFT JOIN ratings r ON r.store_id=s.id
    WHERE s.name ILIKE $1 OR s.email ILIKE $1 OR s.address ILIKE $1
    GROUP BY s.id ORDER BY ${sort} ${direction} NULLS LAST`, [q]);
  res.json({ stores: result.rows });
}));

router.post('/stores', [
  body('name').isLength({ min: 1, max: 120 }),
  body('email').isEmail().normalizeEmail(),
  body('address').isLength({ max: 400 }),
  body('ownerId').optional({ values: 'falsy' }).isInt({ min: 1 }),
  validate
], asyncHandler(async (req,res) => {
  const { name,email,address,ownerId=null } = req.body;
  const result = await db.query(
    'INSERT INTO stores(name,email,address,owner_id) VALUES($1,$2,$3,$4) RETURNING *',
    [name,email,address,ownerId]
  );
  res.status(201).json({ store: result.rows[0] });
}));

router.get('/users', asyncHandler(async (req,res) => {
  const q = `%${(req.query.search || '').trim()}%`;
  const role = req.query.role;
  const sortMap = { name: 'name', email: 'email', address: 'address', role: 'role' };
  const sort = sortMap[req.query.sort] || 'name';
  const direction = req.query.order === 'desc' ? 'DESC' : 'ASC';
  const values = [q];
  let roleClause = '';
  if (['ADMIN','USER','OWNER'].includes(role)) { values.push(role); roleClause = ' AND role=$2'; }
  const result = await db.query(
    `SELECT id,name,email,address,role,created_at FROM users
     WHERE (name ILIKE $1 OR email ILIKE $1 OR address ILIKE $1)${roleClause}
     ORDER BY ${sort} ${direction}`, values);
  res.json({ users: result.rows });
}));

router.post('/users', [
  body('name').isLength({ min: 20, max: 60 }),
  body('email').isEmail().normalizeEmail(),
  body('address').isLength({ max: 400 }),
  body('password').isLength({ min: 8, max: 16 }).matches(/[A-Z]/).matches(/[^A-Za-z0-9]/),
  body('role').isIn(['ADMIN','USER','OWNER']),
  validate
], asyncHandler(async (req,res) => {
  const { name,email,address,password,role } = req.body;
  const hash = await bcrypt.hash(password,12);
  const result = await db.query(
    `INSERT INTO users(name,email,address,password_hash,role)
     VALUES($1,$2,$3,$4,$5) RETURNING id,name,email,address,role`,
    [name,email,address,hash,role]);
  res.status(201).json({ user: result.rows[0] });
}));

router.get('/users/:id', [param('id').isInt({ min: 1 }), validate], asyncHandler(async (req,res) => {
  const result = await db.query(`
    SELECT u.id,u.name,u.email,u.address,u.role,
      CASE WHEN u.role='OWNER' THEN (
        SELECT ROUND(AVG(r.score)::numeric,2) FROM stores s LEFT JOIN ratings r ON r.store_id=s.id WHERE s.owner_id=u.id
      ) ELSE NULL END AS store_rating
    FROM users u WHERE u.id=$1`, [req.params.id]);
  if (!result.rowCount) return res.status(404).json({ message: 'User not found' });
  res.json({ user: result.rows[0] });
}));

module.exports = router;
