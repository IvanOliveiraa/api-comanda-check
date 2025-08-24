import express from "express";
import pool from "./db.js"; // importa a pool configurada

const app = express();
const PORT = process.env.PORT || 3000;

app.get("/comandas", async (req, res) => {
  const sql = `
    SELECT
  dp1.idcontrole::text AS numcomanda,
  CASE
    WHEN bool_or(d1.status = 'B') THEN 'Comanda Bloqueada'::text
    WHEN bool_or(d1.status = 'A') THEN 'Comanda aberta'::text
  END AS status
FROM documento d1
JOIN documento_pedido dp1 ON d1.iddocumento = dp1.iddocumento
WHERE d1.idempresa = 1
  AND d1.modelo = 'PD'
  AND d1.flagfinalizado = 'T'
  AND d1.flagcancelado = 'F'
  AND dp1.tipocontrole IN ('A','C')
  AND d1.status IN ('A','B')
  AND EXISTS (
    SELECT 1
    FROM documento_mercadoria dm1
    WHERE dm1.iddocumento = d1.iddocumento
      AND dm1.flagcancelado = 'F'
  )
GROUP BY dp1.idcontrole
ORDER BY dp1.idcontrole;


  `;

  try {
    const { rows } = await pool.query(sql);
    res.json(rows); // ex.: [{ numcomanda: "123", status: "Comanda aberta" }, ...]
  } catch (err) {
    console.error("Erro ao listar comandas:", err);
    res.status(500).json({ error: "Erro interno ao consultar o banco" });
  }
});

app.get("/comandas/:numcomanda/status", async (req, res) => {
  const numcomanda = req.params.numcomanda;

  const sql = `
    SELECT CASE
      -- PRIORIDADE: BLOQUEADA
      WHEN EXISTS (
        SELECT 1
        FROM documento d1
        JOIN documento_pedido dp1 ON d1.iddocumento = dp1.iddocumento
        WHERE dp1.idcontrole::text = $1
          AND d1.idempresa      = 1
          AND d1.modelo         = 'PD'
          AND d1.flagfinalizado = 'T'
          AND d1.flagcancelado  = 'F'
          AND TRIM(UPPER(d1.status)) = 'B'
          AND dp1.tipocontrole IN ('A','C')
          -- Nota: não exigimos mercadoria ativa para "bloqueada"
      ) THEN 'Comanda bloqueada'::text

      -- ABERTA: mantém exigência de mercadoria ativa
      WHEN EXISTS (
        SELECT 1
        FROM documento d1
        JOIN documento_pedido dp1 ON d1.iddocumento = dp1.iddocumento
        WHERE dp1.idcontrole::text = $1
          AND d1.idempresa      = 1
          AND d1.modelo         = 'PD'
          AND d1.flagfinalizado = 'T'
          AND d1.flagcancelado  = 'F'
          AND TRIM(UPPER(d1.status)) = 'A'
          AND dp1.tipocontrole IN ('A','C')
          AND EXISTS (
            SELECT 1
            FROM documento_mercadoria dm1
            WHERE dm1.iddocumento = d1.iddocumento
              AND dm1.flagcancelado = 'F'
          )
      ) THEN 'Comanda aberta'::text

      ELSE 'Comanda disponivel'::text
    END AS status;
  `;

  try {
    const { rows } = await pool.query(sql, [numcomanda]);
    const status = rows[0]?.status ?? 'Comanda disponivel';
    res.json({ numcomanda, status });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro ao consultar banco' });
  }
});


app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});
