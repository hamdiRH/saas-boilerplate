import { PGlite } from '@electric-sql/pglite';

async function main() {
  const db = await PGlite.create();
  try {
    await db.exec(`
      CREATE TABLE project (id text primary key, organization_id text not null, name text not null);
      INSERT INTO project VALUES ('1', 'org-a', 'A1'), ('2', 'org-b', 'B1');
      CREATE ROLE app_user NOLOGIN;
      GRANT SELECT, INSERT, UPDATE, DELETE ON project TO app_user;
      ALTER TABLE project ENABLE ROW LEVEL SECURITY;
      CREATE POLICY tenant_isolation ON project
        USING (organization_id = current_setting('app.org_id', true))
        WITH CHECK (organization_id = current_setting('app.org_id', true));
    `);

    const asTenant = async (orgId: string) => {
      await db.exec('BEGIN');
      try {
        await db.exec('SET LOCAL ROLE app_user');
        await db.query('SELECT set_config($1, $2, true)', ['app.org_id', orgId]);
        const { rows } = await db.query('SELECT name FROM project');
        await db.exec('COMMIT');
        return rows;
      } catch (error) {
        await db.exec('ROLLBACK');
        throw error;
      }
    };

    const superuserRows = await db.query('SELECT name FROM project');
    console.log('as superuser (no SET ROLE):', superuserRows.rows);
    console.log('tenant A:', await asTenant('org-a'));
    console.log('tenant B:', await asTenant('org-b'));
  } finally {
    await db.close();
  }
}

void main();
