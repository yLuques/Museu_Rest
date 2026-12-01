const { pool } = require("../config/database");

function montarMidia(linha) {
    return {
        id_midia: linha.id_midia,
        id_item: linha.id_item,
        tipo_midia: linha.tipo_midia,
        arquivo_url: linha.arquivo_url,
        descricao: linha.descricao
    };
}

async function listar() {
    const [linhas] = await pool.query("SELECT * FROM MIDIA ORDER BY id_midia DESC");
    return linhas.map(montarMidia);
}

async function buscarPorId(id_midia) {
    const [linhas] = await pool.execute(
        "SELECT * FROM MIDIA WHERE id_midia = ?",
        [id_midia]
    );
    return linhas.length ? montarMidia(linhas[0]) : null;
}

async function criar(dadosMidias, id_item) {
    const [resultado] = await pool.execute(
        `INSERT INTO MIDIA (id_item, tipo_midia, arquivo_url, descricao)
         VALUES (?, ?, ?, ?)`,
        [id_item, dadosMidias.tipo_midia, dadosMidias.arquivo_url, dadosMidias.descricao ?? null]
    );
    return buscarPorId(resultado.insertId);
}

async function atualizar(id_midia, dadosMidias) {
    const [resultado] = await pool.execute(
        `UPDATE MIDIA
         SET tipo_midia = ?, arquivo_url = ?, descricao = ?
         WHERE id_midia = ?`,
        [dadosMidias.tipo_midia, dadosMidias.arquivo_url, dadosMidias.descricao ?? null, id_midia]
    );
    if (!resultado.affectedRows) return buscarPorId(id_midia);
    return buscarPorId(id_midia);
}

async function remover(id_midia) {
    const [resultado] = await pool.execute(
        "DELETE FROM MIDIA WHERE id_midia = ?",
        [id_midia]
    );
    return resultado.affectedRows > 0;
}

module.exports = { listar, buscarPorId, criar, atualizar, remover };
