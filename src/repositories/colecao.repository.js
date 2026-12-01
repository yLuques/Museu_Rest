const { pool } = require("../config/database");

function montarColecao(linha) {
    return {
        id_colecao: linha.id_colecao,
        titulo: linha.titulo,
        descricao: linha.descricao,
        imagem_url: linha.imagem_url ?? null,
        data_cadastro: linha.data_cadastro ?? null,
        total_itens: Number(linha.total_itens ?? 0)
    };
}

async function listar() {
    try {
        const [linhas] = await pool.query(
            `SELECT c.id_colecao, c.titulo, c.descricao, c.imagem_url, c.data_cadastro,
                    COUNT(DISTINCT ci.id_item) AS total_itens
             FROM COLECAO c
             LEFT JOIN COLECAO_ITEM ci ON ci.id_colecao = c.id_colecao
             GROUP BY c.id_colecao, c.titulo, c.descricao, c.imagem_url, c.data_cadastro
             ORDER BY c.data_cadastro DESC, c.id_colecao DESC`
        );
        return linhas.map(montarColecao);
    } catch (erro) {
        // Compatibilidade com bancos que ainda não receberam a coluna de data.
        // A migração de imagem_url continua obrigatória para salvar capas.
        if (erro.code !== "ER_BAD_FIELD_ERROR") throw erro;
        const [linhas] = await pool.query(
            `SELECT c.id_colecao, c.titulo, c.descricao, c.imagem_url,
                    NULL AS data_cadastro,
                    COUNT(DISTINCT ci.id_item) AS total_itens
             FROM COLECAO c
             LEFT JOIN COLECAO_ITEM ci ON ci.id_colecao = c.id_colecao
             GROUP BY c.id_colecao, c.titulo, c.descricao, c.imagem_url
             ORDER BY c.id_colecao DESC`
        );
        return linhas.map(montarColecao);
    }
}

async function listaritem() {
    const [linhas] = await pool.query(
        `SELECT ci.id_colecao, ci.id_item
         FROM COLECAO_ITEM ci
         INNER JOIN COLECAO c ON c.id_colecao = ci.id_colecao
         INNER JOIN ITEM_ACERVO i ON i.id_item = ci.id_item
         ORDER BY c.titulo, i.data_cadastro DESC, i.id_item DESC`
    );
    return linhas;
}

async function buscarPorId(id_colecao) {
    try {
        const [linhas] = await pool.execute(
            `SELECT c.id_colecao, c.titulo, c.descricao, c.imagem_url, c.data_cadastro,
                    COUNT(DISTINCT ci.id_item) AS total_itens
             FROM COLECAO c
             LEFT JOIN COLECAO_ITEM ci ON ci.id_colecao = c.id_colecao
             WHERE c.id_colecao = ?
             GROUP BY c.id_colecao, c.titulo, c.descricao, c.imagem_url, c.data_cadastro`,
            [id_colecao]
        );
        return linhas.length ? montarColecao(linhas[0]) : null;
    } catch (erro) {
        if (erro.code !== "ER_BAD_FIELD_ERROR") throw erro;
        const [linhas] = await pool.execute(
            `SELECT c.id_colecao, c.titulo, c.descricao, c.imagem_url,
                    NULL AS data_cadastro,
                    COUNT(DISTINCT ci.id_item) AS total_itens
             FROM COLECAO c
             LEFT JOIN COLECAO_ITEM ci ON ci.id_colecao = c.id_colecao
             WHERE c.id_colecao = ?
             GROUP BY c.id_colecao, c.titulo, c.descricao, c.imagem_url`,
            [id_colecao]
        );
        return linhas.length ? montarColecao(linhas[0]) : null;
    }
}

// Pesquisa título diretamente no SQL em vez de baixar todo o acervo.
async function listarItens(id_colecao, termo = "", pagina = 1, limite = 9) {
    const colecao = await buscarPorId(id_colecao);
    if (!colecao) return null;

    const busca = String(termo || "").trim();
    const like = `%${busca}%`;
    const paginaSolicitada = Math.max(1, Number.parseInt(pagina, 10) || 1);
    const limiteSeguro = Math.min(24, Math.max(1, Number.parseInt(limite, 10) || 9));

    const [contagem] = await pool.execute(
        `SELECT COUNT(*) AS total
         FROM COLECAO_ITEM ci
         INNER JOIN ITEM_ACERVO i ON i.id_item = ci.id_item
         WHERE ci.id_colecao = ?
           AND (? = '' OR i.titulo LIKE ?)`,
        [id_colecao, busca, like]
    );

    const total = Number(contagem[0]?.total || 0);
    const total_paginas = Math.max(1, Math.ceil(total / limiteSeguro));
    const paginaAtual = Math.min(paginaSolicitada, total_paginas);
    const offset = (paginaAtual - 1) * limiteSeguro;

    const [linhas] = await pool.execute(
        `SELECT i.id_item
         FROM COLECAO_ITEM ci
         INNER JOIN ITEM_ACERVO i ON i.id_item = ci.id_item
         WHERE ci.id_colecao = ?
           AND (? = '' OR i.titulo LIKE ?)
         ORDER BY i.data_cadastro DESC, i.id_item DESC
         LIMIT ? OFFSET ?`,
        [id_colecao, busca, like, limiteSeguro, offset]
    );

    const acervoRepository = require("./acervo.repository");
    const dados = await acervoRepository.buscarPorIds(
        linhas.map(linha => linha.id_item)
    );

    return {
        colecao,
        pagina: paginaAtual,
        limite: limiteSeguro,
        offset,
        total,
        total_paginas,
        dados
    };
}

async function buscarIdC(id_item) {
    const [linhas] = await pool.execute(
        `SELECT ci.id_colecao, c.titulo, c.imagem_url
         FROM COLECAO_ITEM ci
         INNER JOIN COLECAO c ON c.id_colecao = ci.id_colecao
         WHERE ci.id_item = ?
         ORDER BY c.titulo`,
        [id_item]
    );
    return linhas;
}

async function criar(dadosColecao) {
    const [resultado] = await pool.execute(
        `INSERT INTO COLECAO (titulo, descricao, imagem_url)
         VALUES (?, ?, ?)`,
        [
            dadosColecao.titulo,
            dadosColecao.descricao ?? null,
            dadosColecao.imagem_url ?? null
        ]
    );
    return buscarPorId(resultado.insertId);
}

async function atualizar(id_colecao, dadosColecao) {
    const atual = await buscarPorId(id_colecao);
    if (!atual) return null;

    await pool.execute(
        `UPDATE COLECAO
         SET titulo = ?, descricao = ?, imagem_url = ?
         WHERE id_colecao = ?`,
        [
            dadosColecao.titulo,
            dadosColecao.descricao ?? null,
            dadosColecao.imagem_url ?? null,
            id_colecao
        ]
    );
    return buscarPorId(id_colecao);
}

async function removerAssociacao(id_colecao, id_item) {
    const [resultado] = await pool.execute(
        `DELETE FROM COLECAO_ITEM WHERE id_colecao = ? AND id_item = ?`,
        [id_colecao, id_item]
    );
    return resultado.affectedRows > 0;
}

async function remover(id_colecao) {
    const conexao = await pool.getConnection();
    let transacaoIniciada = false;
    try {
        await conexao.beginTransaction();
        transacaoIniciada = true;

        const [colecoes] = await conexao.execute(
            `SELECT id_colecao FROM COLECAO WHERE id_colecao = ? FOR UPDATE`,
            [id_colecao]
        );
        if (!colecoes.length) {
            await conexao.rollback();
            transacaoIniciada = false;
            return false;
        }

        // Apaga somente os vínculos; as peças do acervo são mantidas.
        await conexao.execute(
            `DELETE FROM COLECAO_ITEM WHERE id_colecao = ?`,
            [id_colecao]
        );

        const [resultado] = await conexao.execute(
            `DELETE FROM COLECAO WHERE id_colecao = ?`,
            [id_colecao]
        );

        await conexao.commit();
        transacaoIniciada = false;
        return resultado.affectedRows > 0;
    } catch (erro) {
        if (transacaoIniciada) await conexao.rollback();
        throw erro;
    } finally {
        conexao.release();
    }
}

module.exports = {
    listar,
    listaritem,
    buscarPorId,
    listarItens,
    buscarIdC,
    criar,
    atualizar,
    removerAssociacao,
    remover
};
