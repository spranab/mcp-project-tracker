import { createSchema, pool } from './db.js';

async function migrate() {
  console.log('Starting database migration...');
  try {
    await createSchema();
    console.log('Migration completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  } finally {
    await pool.end();
    process.exit(0);
  }
}

migrate();
