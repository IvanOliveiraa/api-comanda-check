// db.js

import pkg from "pg";


const { Pool } = pkg;



// (Opcional) Log de sanidade: NÃO logue a senha
//console.log("[DB] Usando DATABASE_URL (host:", new URL(url).hostname + ", db:", new URL(url).pathname.slice(1) + ")");

const pool = new Pool({
  host: "localhost",        // ou o IP da máquina do Postgres
  port: 5432,
  user: "postgres",
  password: "pl#pg*2!sq.l=pass", // ok com #
  database: "jonas",
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
});

export default pool;
