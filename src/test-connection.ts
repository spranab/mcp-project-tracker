import { pool, query } from './db.js';

async function testConnection() {
  console.log('Testing database connection...\n');
  
  try {
    // Test basic connection
    const result = await query('SELECT NOW() as current_time, version() as pg_version');
    console.log('✓ Database connection successful!');
    console.log(`  Current time: ${result.rows[0].current_time}`);
    console.log(`  PostgreSQL version: ${result.rows[0].pg_version}\n`);
    
    // Check if tables exist
    const tables = await query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
        AND table_name IN ('projects', 'epics', 'stories')
      ORDER BY table_name
    `);
    
    if (tables.rows.length === 3) {
      console.log('✓ All required tables exist:');
      tables.rows.forEach((row: any) => {
        console.log(`  - ${row.table_name}`);
      });
    } else {
      console.log('⚠ Warning: Not all tables exist yet.');
      console.log(`  Found ${tables.rows.length}/3 tables.`);
      console.log('  Run: npm run db:migrate');
    }
    
    // Get row counts
    if (tables.rows.length === 3) {
      console.log('\nCurrent data counts:');
      const projectCount = await query('SELECT COUNT(*) as count FROM projects');
      const epicCount = await query('SELECT COUNT(*) as count FROM epics');
      const storyCount = await query('SELECT COUNT(*) as count FROM stories');
      
      console.log(`  Projects: ${projectCount.rows[0].count}`);
      console.log(`  Epics: ${epicCount.rows[0].count}`);
      console.log(`  Stories: ${storyCount.rows[0].count}`);
    }
    
    console.log('\n✓ Database is ready to use!');
    
  } catch (error) {
    console.error('✗ Database connection failed:');
    if (error instanceof Error) {
      console.error(`  ${error.message}`);
      
      if (error.message.includes('password authentication failed')) {
        console.error('\n  Check your database credentials in .env file');
      } else if (error.message.includes('does not exist')) {
        console.error('\n  The database might not exist. Create it with:');
        console.error('  CREATE DATABASE project_tracker;');
      } else if (error.message.includes('ECONNREFUSED')) {
        console.error('\n  PostgreSQL server is not running or not accessible');
      }
    }
    process.exit(1);
  } finally {
    await pool.end();
  }
}

testConnection();
