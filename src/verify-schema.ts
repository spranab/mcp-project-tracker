import { pool, query } from './db.js';

async function verifySchema() {
  console.log('Verifying database schema...\n');
  
  try {
    // Check if all tables exist
    const tables = await query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
        AND table_name IN ('projects', 'epics', 'stories', 'summaries', 'status_updates', 'context', 'issues')
      ORDER BY table_name
    `);
    
    if (tables.rows.length === 7) {
      console.log('✓ All required tables exist:');
      tables.rows.forEach((row: any) => {
        console.log(`  - ${row.table_name}`);
      });
    } else {
      console.log('✗ Missing tables. Expected 7, found:', tables.rows.length);
      if (tables.rows.length > 0) {
        console.log('  Found:');
        tables.rows.forEach((row: any) => {
          console.log(`  - ${row.table_name}`);
        });
      }
      process.exit(1);
    }
    
    // Check columns for each table
    console.log('\n✓ Verifying table structures...');
    
    const projectCols = await query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'projects' 
      ORDER BY ordinal_position
    `);
    console.log(`  - projects: ${projectCols.rows.length} columns`);
    
    const epicCols = await query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'epics' 
      ORDER BY ordinal_position
    `);
    console.log(`  - epics: ${epicCols.rows.length} columns`);
    
    const storyCols = await query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'stories' 
      ORDER BY ordinal_position
    `);
    console.log(`  - stories: ${storyCols.rows.length} columns`);
    
    const summaryCols = await query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'summaries' 
      ORDER BY ordinal_position
    `);
    console.log(`  - summaries: ${summaryCols.rows.length} columns`);
    
    const statusUpdateCols = await query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'status_updates' 
      ORDER BY ordinal_position
    `);
    console.log(`  - status_updates: ${statusUpdateCols.rows.length} columns`);
    
    const contextCols = await query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'context' 
      ORDER BY ordinal_position
    `);
    console.log(`  - context: ${contextCols.rows.length} columns`);
    
    const issueCols = await query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'issues' 
      ORDER BY ordinal_position
    `);
    console.log(`  - issues: ${issueCols.rows.length} columns`);
    
    // Check foreign keys
    const foreignKeys = await query(`
      SELECT 
        tc.table_name, 
        kcu.column_name,
        ccu.table_name AS foreign_table_name
      FROM information_schema.table_constraints AS tc 
      JOIN information_schema.key_column_usage AS kcu
        ON tc.constraint_name = kcu.constraint_name
      JOIN information_schema.constraint_column_usage AS ccu
        ON ccu.constraint_name = tc.constraint_name
      WHERE tc.constraint_type = 'FOREIGN KEY'
        AND tc.table_name IN ('epics', 'stories', 'issues')
      ORDER BY tc.table_name
    `);
    
    console.log(`\n✓ Foreign key relationships: ${foreignKeys.rows.length} found`);
    foreignKeys.rows.forEach((row: any) => {
      console.log(`  - ${row.table_name}.${row.column_name} → ${row.foreign_table_name}`);
    });
    
    // Check triggers
    const triggers = await query(`
      SELECT trigger_name, event_object_table 
      FROM information_schema.triggers 
      WHERE event_object_table IN ('projects', 'epics', 'stories', 'summaries', 'status_updates', 'context', 'issues')
      ORDER BY event_object_table
    `);
    
    console.log(`\n✓ Triggers: ${triggers.rows.length} found`);
    triggers.rows.forEach((row: any) => {
      console.log(`  - ${row.trigger_name} on ${row.event_object_table}`);
    });
    
    // Get row counts
    console.log('\n✓ Current data counts:');
    const projectCount = await query('SELECT COUNT(*) as count FROM projects');
    const epicCount = await query('SELECT COUNT(*) as count FROM epics');
    const storyCount = await query('SELECT COUNT(*) as count FROM stories');
    const summaryCount = await query('SELECT COUNT(*) as count FROM summaries');
    const statusUpdateCount = await query('SELECT COUNT(*) as count FROM status_updates');
    const contextCount = await query('SELECT COUNT(*) as count FROM context');
    const issueCount = await query('SELECT COUNT(*) as count FROM issues');
    
    console.log(`  Projects: ${projectCount.rows[0].count}`);
    console.log(`  Epics: ${epicCount.rows[0].count}`);
    console.log(`  Stories: ${storyCount.rows[0].count}`);
    console.log(`  Summaries: ${summaryCount.rows[0].count}`);
    console.log(`  Status Updates: ${statusUpdateCount.rows[0].count}`);
    console.log(`  Context Entries: ${contextCount.rows[0].count}`);
    console.log(`  Issues: ${issueCount.rows[0].count}`);
    
    console.log('\n🎉 Database schema is valid and ready to use!');
    console.log('\nNext steps:');
    console.log('1. Configure your MCP client (see MCP_CONFIG.md)');
    console.log('2. Start the server: npm start');
    console.log('3. Try example interactions (see EXAMPLES.md)');
    
  } catch (error) {
    console.error('✗ Verification failed:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

verifySchema();
