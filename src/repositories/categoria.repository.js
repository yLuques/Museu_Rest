const { pool } = require("../config/database");

function montarCategoria(linha) {
    return {
        id_categoria: linha.id_categoria,
        nome: linha.nome,
        descricao: linha.descricao,
        imagem_url: linha.imagem_url ?? null,
        total_itens: Number(linha.total_itens ?? 0)
    };
}

async function listar() {
    const [linhas] = await pool.query(
        `SELECT c.id_categoria, c.nome, c.descricao, c.imagem_url,
                COUNT(i.id_item) AS total_itens
         FROM CATEGORIA c
         LEFT JOIN ITEM_ACERVO i ON i.id_categoria = c.id_categoria
         GROUP BY c.id_categoria, c.nome, c.descricao, c.imagem_url
         ORDER BY c.nome ASC`
    );
    return linhas.map(montarCategoria);
}

async function buscarPorId(id_categoria) {
    const [linhas] = await pool.execute(
        `SELECT c.id_categoria, c.nome, c.descricao, c.imagem_url,
                COUNT(i.id_item) AS total_itens
         FROM CATEGORIA c
         LEFT JOIN ITEM_ACERVO i ON i.id_categoria = c.id_categoria
         WHERE c.id_categoria = ?
         GROUP BY c.id_categoria, c.nome, c.descricao, c.imagem_url`,
        [id_categoria]
    );
    return linhas.length ? montarCategoria(linhas[0]) : null;
}

// A paginação é feita no MySQL, sem carregar todos os itens para a memória do Node.
async function listarItensPorCategoria(id_categoria, pagina = 1, limite = 6, termo = "") {
    const categoria = await buscarPorId(id_categoria);
    if (!categoria) return null;

    const paginaSolicitada = Math.max(1, Number.parseInt(pagina, 10) || 1);
    const limiteSeguro = Math.min(6, Math.max(1, Number.parseInt(limite, 10) || 6));
    const busca = String(termo || "").trim();
    const like = `%${busca}%`;

    const [contagem] = await pool.execute(
        `SELECT COUNT(*) AS total
         FROM ITEM_ACERVO i
         WHERE i.id_categoria = ?
           AND (? = '' OR i.titulo LIKE ?)`,
        [id_categoria, busca, like]
    );

    const total = Number(contagem[0]?.total || 0);
    const totalPaginas = Math.max(1, Math.ceil(total / limiteSeguro));
    const paginaAtual = Math.min(paginaSolicitada, totalPaginas);
    const offset = (paginaAtual - 1) * limiteSeguro;

    const [linhas] = await pool.execute(
        `SELECT i.id_item
         FROM ITEM_ACERVO i
         WHERE i.id_categoria = ?
           AND (? = '' OR i.titulo LIKE ?)
         ORDER BY i.data_cadastro DESC, i.id_item DESC
         LIMIT ? OFFSET ?`,
        [id_categoria, busca, like, limiteSeguro, offset]
    );

    const acervoRepository = require("./acervo.repository");
    const dados = await acervoRepository.buscarPorIds(
        linhas.map(linha => linha.id_item)
    );

    return {
        categoria,
        pagina: paginaAtual,
        limite: limiteSeguro,
        offset,
        total,
        total_paginas: totalPaginas,
        dados: dados.filter(Boolean)
    };
}

async function criar(dadosCategoria) {
    const [resultado] = await pool.execute(
        `INSERT INTO CATEGORIA (nome, descricao, imagem_url)
         VALUES (?, ?, ?)`,
        [
            dadosCategoria.nome,
            dadosCategoria.descricao ?? null,
            dadosCategoria.imagem_url ?? null
        ]
    );
    return buscarPorId(resultado.insertId);
}

async function atualizar(id_categoria, dadosCategoria) {
    const atual = await buscarPorId(id_categoria);
    if (!atual) return null;

    await pool.execute(
        `UPDATE CATEGORIA
         SET nome = ?, descricao = ?, imagem_url = ?
         WHERE id_categoria = ?`,
        [
            dadosCategoria.nome,
            dadosCategoria.descricao ?? null,
            dadosCategoria.imagem_url ?? null,
            id_categoria
        ]
    );

    return buscarPorId(id_categoria);
}

async function remover(id_categoria) {
    const [itens] = await pool.execute(
        `SELECT COUNT(*) AS total FROM ITEM_ACERVO WHERE id_categoria = ?`,
        [id_categoria]
    );
    if (Number(itens[0].total) > 0) {
        const erro = new Error(`Esta categoria possui ${itens[0].total} item(ns) vinculado(s). Reclassifique os itens antes de excluir.`);
        erro.statusCode = 409;
        erro.detalhes = { itens_vinculados: Number(itens[0].total) };
        throw erro;
    }
    const [resultado] = await pool.execute(
        `DELETE FROM CATEGORIA WHERE id_categoria = ?`,
        [id_categoria]
    );
    return resultado.affectedRows > 0;
}

module.exports = { listar, buscarPorId, listarItensPorCategoria, criar, atualizar, remover };
