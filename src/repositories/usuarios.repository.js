const { randomUUID } = require("node:crypto");
const { pool } = require("../config/database");

const consulta = `SELECT CAST(id_usuario AS CHAR) AS id_usuario, nome, email FROM USUARIO`;

async function listar() {
    const [linhas] = await pool.query(`${consulta} ORDER BY nome ASC`);
    return linhas;
}

async function buscarPorId(id_usuario) {
    const [linhas] = await pool.execute(`${consulta} WHERE id_usuario = ?`, [id_usuario]);
    return linhas[0] || null;
}

async function buscarParaLogin(email) {
    const [linhas] = await pool.execute(
        `SELECT CAST(id_usuario AS CHAR) AS id_usuario, nome, email, senha_usuario
         FROM USUARIO WHERE email = ?`,
        [email]
    );
    return linhas[0] || null;
}

async function criar({ nome, email, senha }) {
    const id = randomUUID();
    await pool.execute(
        `INSERT INTO USUARIO (id_usuario, nome, email, senha_usuario) VALUES (?, ?, ?, ?)`,
        [id, nome, email, senha]
    );
    return buscarPorId(id);
}

async function atualizar(id_usuario, dados) {
    const campos = [];
    const valores = [];
    if (dados.nome !== undefined) { campos.push("nome = ?"); valores.push(dados.nome); }
    if (dados.email !== undefined) { campos.push("email = ?"); valores.push(dados.email); }
    if (dados.senha_usuario !== undefined) { campos.push("senha_usuario = ?"); valores.push(dados.senha_usuario); }
    if (!campos.length) return buscarPorId(id_usuario);
    valores.push(id_usuario);
    const [resultado] = await pool.execute(
        `UPDATE USUARIO SET ${campos.join(", ")} WHERE id_usuario = ?`, valores
    );
    if (!resultado.affectedRows) return buscarPorId(id_usuario);
    return buscarPorId(id_usuario);
}

async function remover(id_usuario) {
    const conexao = await pool.getConnection();
    let transacaoIniciada = false;
    try {
        await conexao.beginTransaction();
        transacaoIniciada = true;
        const [usuarios] = await conexao.execute(
            `SELECT id_usuario FROM USUARIO WHERE id_usuario = ? FOR UPDATE`, [id_usuario]
        );
        if (!usuarios.length) {
            await conexao.rollback(); transacaoIniciada = false; return false;
        }
        const [itens] = await conexao.execute(
            `SELECT COUNT(*) AS total FROM ITEM_ACERVO WHERE id_usuario_cadastro = ?`, [id_usuario]
        );
        const total = Number(itens[0].total);
        if (total > 0) {
            const erro = new Error(`Este usuário possui ${total} item(ns) cadastrado(s) no acervo. Transfira os itens antes de excluir a conta.`);
            erro.statusCode = 409;
            erro.detalhes = { itens_cadastrados: total };
            throw erro;
        }
        const [resultado] = await conexao.execute(`DELETE FROM USUARIO WHERE id_usuario = ?`, [id_usuario]);
        await conexao.commit(); transacaoIniciada = false;
        return resultado.affectedRows > 0;
    } catch (erro) {
        if (transacaoIniciada) await conexao.rollback();
        if (erro.code === "ER_ROW_IS_REFERENCED_2") {
            erro.statusCode = 409;
            erro.message = "Não é possível excluir este usuário porque existem registros vinculados à conta.";
        }
        throw erro;
    } finally { conexao.release(); }
}

module.exports = { listar, buscarParaLogin, buscarPorId, criar, atualizar, remover };
