import 'dotenv/config';
import pg from 'pg';

const client = new pg.Client({
  host: process.env.PGHOST,
  port: Number(process.env.PGPORT || 5432),
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  database: process.env.PGDATABASE,
  ssl: false,
});

async function main() {
  try {
    await client.connect();

    const result = await client.query(`
      SELECT
        current_database() AS database_name,
        current_user AS database_user,
        inet_server_addr() AS server_address,
        inet_server_port() AS server_port
    `);

    console.log(result.rows[0]);
  } catch (error) {
    console.error('Błąd połączenia:', error);
  } finally {
    await client.end();
  }
}

main();