# PostgreSQL Setup Guide for Windows

If you don't have PostgreSQL installed or need help configuring it, this guide will help.

## Installing PostgreSQL on Windows

### Option 1: Official Installer (Recommended)

1. Download PostgreSQL from [https://www.postgresql.org/download/windows/](https://www.postgresql.org/download/windows/)
2. Run the installer
3. During installation:
   - Remember the password you set for the `postgres` user
   - Default port is `5432` (use this unless you have a reason to change)
   - Install Stack Builder is optional

### Option 2: Using Chocolatey

If you have Chocolatey installed:

```powershell
choco install postgresql
```

## Verifying PostgreSQL is Running

### Check Service Status

```powershell
Get-Service -Name postgresql*
```

Should show status as "Running"

### Start PostgreSQL Service

If it's not running:

```powershell
Start-Service -Name postgresql-x64-16  # Adjust version number
```

Or use Services app (Win+R → `services.msc`)

## Connecting to PostgreSQL

### Using psql (Command Line)

```powershell
# Connect as postgres superuser
psql -U postgres

# You'll be prompted for the password you set during installation
```

### Using pgAdmin (GUI)

1. Open pgAdmin (installed with PostgreSQL)
2. Connect to PostgreSQL server
3. Use the password you set during installation

## Creating the Project Tracker Database

### Method 1: Using psql

```powershell
# Connect to PostgreSQL
psql -U postgres

# Then in psql:
CREATE DATABASE project_tracker;

# Verify it was created
\l

# Exit psql
\q
```

### Method 2: Using pgAdmin

1. Right-click "Databases" in the tree
2. Create → Database
3. Name: `project_tracker`
4. Click "Save"

## Setting Up Your .env File

1. Copy the example file:
```powershell
copy .env.example .env
```

2. Edit `.env` with your settings:

### If using default postgres user:
```
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/project_tracker
```

Replace `your_password` with the password you set during PostgreSQL installation.

### If you created a specific user:
```
DATABASE_URL=postgresql://tracker_user:user_password@localhost:5432/project_tracker
```

## Creating a Dedicated Database User (Optional but Recommended)

For better security, create a user specifically for this project:

```sql
-- Connect as postgres superuser first
psql -U postgres

-- Create user
CREATE USER tracker_user WITH PASSWORD 'your_secure_password';

-- Create database owned by this user
CREATE DATABASE project_tracker OWNER tracker_user;

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE project_tracker TO tracker_user;

-- Exit
\q
```

Then use this in your `.env`:
```
DATABASE_URL=postgresql://tracker_user:your_secure_password@localhost:5432/project_tracker
```

## Testing Your Connection

Run the connection test:

```powershell
npm run db:test
```

Expected output:
```
✓ Database connection successful!
  Current time: [timestamp]
  PostgreSQL version: [version info]

⚠ Warning: Not all tables exist yet.
  Found 0/3 tables.
  Run: npm run db:migrate
```

## Common Issues and Solutions

### Issue: "password authentication failed"

**Solution:**
- Check your password in `.env` is correct
- Try connecting with psql to verify: `psql -U postgres`
- Reset password if needed:
  ```sql
  ALTER USER postgres PASSWORD 'new_password';
  ```

### Issue: "ECONNREFUSED" or "Connection refused"

**Solutions:**
1. PostgreSQL service is not running:
   ```powershell
   Start-Service -Name postgresql-x64-16
   ```

2. Wrong port number:
   - Check what port PostgreSQL is using
   - Find `postgresql.conf` (usually in `C:\Program Files\PostgreSQL\16\data\`)
   - Look for `port = 5432`
   - Update `.env` if different

3. PostgreSQL not listening on localhost:
   - Check `postgresql.conf` for `listen_addresses = '*'` or `'localhost'`
   - Check `pg_hba.conf` has: `host all all 127.0.0.1/32 md5`

### Issue: "database does not exist"

**Solution:**
Create the database:
```powershell
psql -U postgres -c "CREATE DATABASE project_tracker;"
```

### Issue: "permission denied" when creating tables

**Solutions:**
1. Use a superuser account or database owner
2. Grant proper privileges:
   ```sql
   GRANT ALL PRIVILEGES ON DATABASE project_tracker TO your_user;
   ```

### Issue: Can't find psql command

**Solution:**
Add PostgreSQL to PATH:

1. Open Environment Variables (Win+R → `sysdm.cpl` → Advanced → Environment Variables)
2. Edit "Path" under System variables
3. Add: `C:\Program Files\PostgreSQL\16\bin` (adjust version number)
4. Restart PowerShell

## Environment Variables Explained

### DATABASE_URL Format:
```
postgresql://[user]:[password]@[host]:[port]/[database]
```

Example:
```
postgresql://tracker_user:mypass123@localhost:5432/project_tracker
```

### Alternative: Individual Parameters

Instead of `DATABASE_URL`, you can use:
```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=project_tracker
DB_USER=tracker_user
DB_PASSWORD=mypass123
```

Update `src/db.ts` to use these if preferred.

## Verifying Everything Works

1. **Test connection:**
   ```powershell
   npm run db:test
   ```

2. **Run migrations:**
   ```powershell
   npm run db:migrate
   ```

3. **Test again:**
   ```powershell
   npm run db:test
   ```

   Should now show:
   ```
   ✓ All required tables exist:
     - epics
     - projects
     - stories
   
   Current data counts:
     Projects: 0
     Epics: 0
     Stories: 0
   
   ✓ Database is ready to use!
   ```

## Quick PostgreSQL Commands Reference

```sql
-- List all databases
\l

-- Connect to a database
\c project_tracker

-- List all tables
\dt

-- Describe a table
\d projects

-- See all data in a table
SELECT * FROM projects;

-- Count rows
SELECT COUNT(*) FROM projects;

-- Delete all data (careful!)
TRUNCATE projects, epics, stories CASCADE;

-- Drop database (careful!)
DROP DATABASE project_tracker;

-- Exit psql
\q
```

## PostgreSQL Tools

### Recommended GUI Tools:
1. **pgAdmin** - Free, comes with PostgreSQL
2. **DBeaver** - Free, supports many databases
3. **TablePlus** - Paid, very user-friendly
4. **DataGrip** - Paid (JetBrains)

### Command Line:
- **psql** - Official PostgreSQL CLI client

## Need More Help?

- PostgreSQL Documentation: [https://www.postgresql.org/docs/](https://www.postgresql.org/docs/)
- PostgreSQL Windows Guide: [https://www.postgresql.org/docs/current/tutorial-install.html](https://www.postgresql.org/docs/current/tutorial-install.html)
- PostgreSQL Tutorial: [https://www.postgresqltutorial.com/](https://www.postgresqltutorial.com/)

## Next Steps

Once PostgreSQL is set up and working:

1. Configure your MCP client (Claude Desktop, etc.) - see `MCP_CONFIG.md`
2. Start the MCP server: `npm start`
3. Try example interactions - see `EXAMPLES.md`
