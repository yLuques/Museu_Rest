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
  try {
    await conexao.beginTransaction(); //inicia a transação
    const [resultadoMusica] = await conexao.execute(
    `UPDATE MUSICA 
    SET 
    titulo=?, 
    compositor=?,
    ano_composicao=?,
    descricao=?
    WHERE id_musica=?`,
      [
        dadosMusica.titulo,
        dadosMusica.compositor,
        dadosMusica.ano_composicao,
        dadosMusica.descricao,
        id_musica
      ],
    );
    

    if (resultadoMusica.affectedRows === 0) {
      //nenhuma linha foi 'afetada'
      await conexao.rollback(); //daremos rollback, pois ocorreu algo!
      return null;
    }
    await conexao.commit(); //senão, damos commit e devolvemos o item
    return buscarPorId(id_musica);
  } catch (erro) {
    await conexao.rollback(); //por garantia, damos rollback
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
