const router = require('express').Router();
const { body } = require('express-validator');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');

const passwordRule = body('password')
  .isLength({ min: 8, max: 16 }).withMessage('Password must be 8-16 characters')
  .matches(/[A-Z]/).withMessage('Password must include an uppercase letter')
  .matches(/[^A-Za-z0-9]/).withMessage('Password must include a special character');

function tokenFor(user) {
  return jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '12h' });
}

router.post('/register', [
  body('name').isLength({ min: 20, max: 60 }),
  body('email').isEmail().normalizeEmail(),
  body('address').optional({ values: 'falsy' }).isLength({ max: 400 }),
  passwordRule,
  validate
], asyncHandler(async (req, res) => {
  const { name, email, address = '', password } = req.body;
  const hash = await bcrypt.hash(password, 12);
  const result = await db.query(
    `INSERT INTO users(name,email,address,password_hash,role)
     VALUES($1,$2,$3,$4,'USER')
     RETURNING id,name,email,address,role`,
    [name, email, address, hash]
  );
  const user = result.rows[0];
  res.status(201).json({ user, token: tokenFor(user) });
}));

router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
  validate
], asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const result = await db.query('SELECT * FROM users WHERE email=$1', [email]);
  const user = result.rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }
  const safeUser = { id: user.id, name: user.name, email: user.email, address: user.address, role: user.role };
  res.json({ user: safeUser, token: tokenFor(safeUser) });
}));

router.get('/me', authenticate, (req, res) => res.json({ user: req.user }));

router.patch('/password', authenticate, [
  body('currentPassword').notEmpty(),
  passwordRule.withMessage('New password does not meet requirements'),
  validate
], asyncHandler(async (req, res) => {
  const { currentPassword, password } = req.body;
  const found = await db.query('SELECT password_hash FROM users WHERE id=$1', [req.user.id]);
  if (!(await bcrypt.compare(currentPassword, found.rows[0].password_hash))) {
    return res.status(400).json({ message: 'Current password is incorrect' });
  }
  const hash = await bcrypt.hash(password, 12);
  await db.query('UPDATE users SET password_hash=$1 WHERE id=$2', [hash, req.user.id]);
  res.json({ message: 'Password updated successfully' });
}));

module.exports = router;
