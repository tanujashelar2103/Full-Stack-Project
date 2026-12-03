require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./db');

async function main() {
  const accounts = [
    ['System Administrator Account','admin@example.com','Admin@123','ADMIN',''],
    ['Demo Store Owner Account','owner@example.com','Owner@123','OWNER',''],
    ['Demo Normal User Account','user@example.com','User@123','USER','']
  ];
  const ids = {};
  for (const [name,email,password,role,address] of accounts) {
    const hash = await bcrypt.hash(password,12);
    const result = await db.query(
      `INSERT INTO users(name,email,address,password_hash,role)
       VALUES($1,$2,$5,$3,$4) ON CONFLICT(email) DO UPDATE SET email=EXCLUDED.email
       RETURNING id`, [name,email,hash,role,address]);
    ids[role] = result.rows[0].id;
  }
  await db.query(
    `INSERT INTO stores(name,email,address,owner_id)
     VALUES($1,$2,$3,$4) ON CONFLICT(email) DO NOTHING`,
    ['Demo Store','store@example.com','100 Example Street, Pune',ids.OWNER]);
  await db.query(
    `INSERT INTO ratings(user_id,store_id,score)
     SELECT $1,id,5 FROM stores WHERE email='store@example.com'
     ON CONFLICT(user_id,store_id) DO NOTHING`, [ids.USER]);
  console.log('Seed complete');
  await db.pool.end();
}
main().catch(async e => { console.error(e); await db.pool.end(); process.exit(1); });
