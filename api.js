import express from "express";
import pool from "./db.js"; // importa a pool configurada

const app = express();
const PORT = process.env.PORT || 3000;

app.get("/comandas", async (req, res) => {
  const sql = `
    SELECT DISTINCT
      dp1.idcontrole::text AS numcomanda,
      'Comanda aberta'::text AS status
    FROM documento d1
    JOIN documento_pedido dp1 ON d1.iddocumento = dp1.iddocumento
    WHERE d1.idempresa      = 1
      AND d1.modelo         = 'PD'
      AND d1.flagfinalizado = 'T'
      AND d1.flagcancelado  = 'F'
      AND d1.status         = 'A'
      AND dp1.tipocontrole IN ('A','C')
      AND EXISTS (
        SELECT 1
        FROM documento_mercadoria dm1
        WHERE dm1.iddocumento = d1.iddocumento
          AND dm1.flagcancelado = 'F'
      )
    ORDER BY numcomanda;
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
    SELECT EXISTS (
      SELECT 1
      FROM documento d1
      JOIN documento_pedido dp1 ON d1.iddocumento = dp1.iddocumento
      WHERE dp1.idcontrole::text = $1
        AND d1.idempresa      = 1
        AND d1.modelo         = 'PD'
        AND d1.flagfinalizado = 'T'
        AND d1.flagcancelado  = 'F'
        AND d1.status         = 'A'
        AND dp1.tipocontrole IN ('A','C')
        AND EXISTS (
          SELECT 1
          FROM documento_mercadoria dm1
          WHERE dm1.iddocumento = d1.iddocumento
            AND dm1.flagcancelado = 'F'
        )
    ) AS aberta;
  `;

  try {
    const { rows } = await pool.query(sql, [numcomanda]);
    const aberta = rows[0]?.aberta;
    res.json({
      numcomanda,
      status: aberta ? "Comanda aberta" : "Disponível para uso",
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro ao consultar banco" });
  }
});

app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});
