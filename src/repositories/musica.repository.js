const { pool } = require("../config/database");
const consultarMusica = "SELECT * FROM MUSICA";
function montarMusica(linha) {
  return {
    id_musica: linha.id_musica,
    titulo: linha.titulo,
    compositor: linha.compositor,
    ano_composicao: linha.ano_composicao,
    descricao: linha.descricao

  };
}

async function listar() {
  const [linhas] = await pool.query(`${consultarMusica} ORDER BY id_musica DESC`);
  return linhas.map(montarMusica);
}

async function buscarPorId(id_musica) {
  const [linhas] = await pool.query(`${consultarMusica} WHERE id_musica = ?`, [
    id_musica,
  ]);
  if (linhas.length === 0) {
    return null;
  }
  return montarMusica(linhas[0]);
}
async function criar(dadosMusica) {
  const musica = {
    titulo: dadosMusica.titulo,
    compositor: dadosMusica.compositor ?? null,
    ano_composicao: dadosMusica.ano_composicao ?? null,
    descricao: dadosMusica.descricao ?? null
  };
  const sql = "insert MUSICA SET ?";
  //o resultado devolve o id inserido em um método chamado insertId
  const [resultado] = await pool.query(sql, [musica]);
  return buscarPorId(resultado.insertId);
}

async function atualizar(id_musica, dadosMusica) {
  const conexao = await pool.getConnection();
  let transacaoIniciada = false;
  try {
    await conexao.beginTransaction();
    transacaoIniciada = true;

    const [existente] = await conexao.execute(
      `SELECT id_musica FROM MUSICA WHERE id_musica = ? FOR UPDATE`,
      [id_musica]
    );
    if (!existente.length) {
      await conexao.rollback();
      transacaoIniciada = false;
      return null;
    }

    await conexao.execute(
      `UPDATE MUSICA
       SET titulo = ?, compositor = ?, ano_composicao = ?, descricao = ?
       WHERE id_musica = ?`,
      [
        dadosMusica.titulo,
        dadosMusica.compositor ?? null,
        dadosMusica.ano_composicao ?? null,
        dadosMusica.descricao ?? null,
        id_musica
      ]
    );

    await conexao.commit();
    transacaoIniciada = false;
    return buscarPorId(id_musica);
  } catch (erro) {
    if (transacaoIniciada) await conexao.rollback();
    throw erro;
  } finally {
    conexao.release();
  }
}

async function remover(id_musica) {
  const [resultado] = await pool.execute("DELETE FROM MUSICA where id_musica=?", [
    id_musica,
  ]);
  return resultado.affectedRows > 0;
}
module.exports = { listar, buscarPorId, criar, atualizar, remover };
