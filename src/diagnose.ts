import { pool, query } from './db.js';

async function diagnose() {
  console.log('=== Database Diagnostic ===\n');
  
  try {
    // Check connection details
    const dbInfo = await query('SELECT current_database() as db, current_user as user, version() as version');
    console.log('Connected to:');
    console.log(`  Database: ${dbInfo.rows[0].db}`);
    console.log(`  User: ${dbInfo.rows[0].user}`);
    console.log(`  Version: ${dbInfo.rows[0].version.split('\n')[0]}\n`);
    
    // Check all schemas
    const schemas = await query(`
      SELECT schema_name 
      FROM information_schema.schemata 
      WHERE schema_name NOT IN ('information_schema', 'pg_catalog', 'pg_toast')
      ORDER BY schema_name
    `);
    console.log('Available schemas:');
    schemas.rows.forEach((row: any) => {
      console.log(`  - ${row.schema_name}`);
    });
    
    // Check ALL tables in ALL schemas
    const allTables = await query(`
      SELECT table_schema, table_name 
      FROM information_schema.tables 
      WHERE table_type = 'BASE TABLE'
        AND table_schema NOT IN ('information_schema', 'pg_catalog', 'pg_toast')
      ORDER BY table_schema, table_name
    `);
    
    console.log(`\nAll tables found (${allTables.rows.length} total):`);
    if (allTables.rows.length === 0) {
      console.log('  (none)');
    } else {
      allTables.rows.forEach((row: any) => {
        console.log(`  - ${row.table_schema}.${row.table_name}`);
      });
    }
    
    // Check if our specific tables exist anywhere
    const ourTables = await query(`
      SELECT table_schema, table_name 
      FROM information_schema.tables 
      WHERE table_name IN ('projects', 'epics', 'stories')
      ORDER BY table_schema, table_name
    `);
    
    console.log(`\nLooking for our tables (projects, epics, stories):`);
    if (ourTables.rows.length === 0) {
      console.log('  ✗ Not found in any schema');
      console.log('\n  ACTION NEEDED: Run the schema creation SQL:');
      console.log('    psql -h 192.168.4.176 -U tracker_user -d project_tracker -f setup-verify.sql');
    } else {
      console.log('  ✓ Found in:');
      ourTables.rows.forEach((row: any) => {
        console.log(`    - ${row.table_schema}.${row.table_name}`);
      });
    }
    
    // Check search path
    const searchPath = await query('SHOW search_path');
    console.log(`\nCurrent search_path: ${searchPath.rows[0].search_path}`);
    
  } catch (error) {
    console.error('\n✗ Error:', error);
  } finally {
    await pool.end();
  }
}

diagnose();
