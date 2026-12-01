const { pool } = require("../config/database");

const consultarAcervoDetalhado = `
    SELECT
        i.id_item,
        i.id_categoria,
        c.nome AS Categoria,
        i.titulo,
        i.descricao,
        i.origem,
        i.data_aquisicao,
        i.estado_conservacao,
        i.status,
        i.data_cadastro,
        i.data_alteracao,
        i.id_usuario_cadastro,
        d.id_item AS documento_id_item,
        d.tipo_documento,
        d.autor AS documento_autor,
        d.data_documento,
        ins.id_item AS instrumento_id_item,
        ins.tipo_instrumento,
        ins.fabricante,
        ins.ano_fabricacao,
        ins.antigo_dono,
        p.id_item AS partitura_id_item,
        p.id_musica,
        p.autor AS partitura_autor,
        p.ano_criacao,
        p.arquivo_url,
        m.titulo AS musica_titulo,
        m.compositor AS musica_compositor,
        m.ano_composicao AS musica_ano_composicao
    FROM ITEM_ACERVO AS i
    INNER JOIN CATEGORIA AS c ON c.id_categoria = i.id_categoria
    LEFT JOIN DOCUMENTO AS d ON d.id_item = i.id_item
    LEFT JOIN INSTRUMENTO AS ins ON ins.id_item = i.id_item
    LEFT JOIN PARTITURA AS p ON p.id_item = i.id_item
    LEFT JOIN MUSICA AS m ON m.id_musica = p.id_musica
`;

function montarAcervo(linha) {
    let especializacao = null;

    if (linha.documento_id_item != null) {
        especializacao = {
            tipo: "documento",
            dados: {
                tipo_documento: linha.tipo_documento,
                autor: linha.documento_autor,
                data_documento: linha.data_documento
            }
        };
    } else if (linha.instrumento_id_item != null) {
        especializacao = {
            tipo: "instrumento",
            dados: {
                tipo_instrumento: linha.tipo_instrumento,
                fabricante: linha.fabricante,
                ano_fabricacao: linha.ano_fabricacao,
                antigo_dono: linha.antigo_dono
            }
        };
    } else if (linha.partitura_id_item != null) {
        especializacao = {
            tipo: "partitura",
            dados: {
                id_musica: linha.id_musica,
                autor: linha.partitura_autor,
                ano_criacao: linha.ano_criacao,
                arquivo_url: linha.arquivo_url,
                musica_titulo: linha.musica_titulo,
                musica_compositor: linha.musica_compositor,
                musica_ano_composicao: linha.musica_ano_composicao
            }
        };
    }

    return {
        id_item: linha.id_item,
        id_categoria: linha.id_categoria,
        Categoria: linha.Categoria,
        titulo: linha.titulo,
        descricao: linha.descricao,
        origem: linha.origem,
        data_aquisicao: linha.data_aquisicao,
        estado_conservacao: linha.estado_conservacao,
        status: linha.status,
        data_cadastro: linha.data_cadastro,
        data_alteracao: linha.data_alteracao,
        id_usuario_cadastro: linha.id_usuario_cadastro,
        especializacao,
        colecoes: [],
        midias: []
    };
}

async function anexarRelacionamentos(acervos, executor = pool) {
    if (!acervos.length) return acervos;

    const ids = acervos.map(item => item.id_item);
    const [midias] = await executor.query(
        `SELECT id_midia, id_item, tipo_midia, arquivo_url, descricao
         FROM MIDIA WHERE id_item IN (?) ORDER BY id_midia`,
        [ids]
    );
    const [colecoes] = await executor.query(
        `SELECT ci.id_item, c.id_colecao, c.titulo
         FROM COLECAO_ITEM ci
         INNER JOIN COLECAO c ON c.id_colecao = ci.id_colecao
         WHERE ci.id_item IN (?)
         ORDER BY c.titulo`,
        [ids]
    );

    const midiasPorItem = new Map();
    const colecoesPorItem = new Map();

    for (const midia of midias) {
        if (!midiasPorItem.has(midia.id_item)) midiasPorItem.set(midia.id_item, []);
        midiasPorItem.get(midia.id_item).push(midia);
    }

    for (const colecao of colecoes) {
        if (!colecoesPorItem.has(colecao.id_item)) colecoesPorItem.set(colecao.id_item, []);
        colecoesPorItem.get(colecao.id_item).push({
            id_colecao: colecao.id_colecao,
            titulo: colecao.titulo
        });
    }

    return acervos.map(item => ({
        ...item,
        midias: midiasPorItem.get(item.id_item) || [],
        colecoes: colecoesPorItem.get(item.id_item) || []
    }));
}

async function listar() {
    const [linhas] = await pool.query(
        `${consultarAcervoDetalhado} ORDER BY i.data_cadastro DESC, i.id_item DESC`
    );
    return anexarRelacionamentos(linhas.map(montarAcervo));
}

async function buscarPorId(id_item) {
    const [linhas] = await pool.execute(
        `${consultarAcervoDetalhado} WHERE i.id_item = ?`,
        [id_item]
    );
    if (!linhas.length) return null;
    const [resultado] = await anexarRelacionamentos([montarAcervo(linhas[0])]);
    return resultado;
}

// Buscar vários itens em lote, evitando uma consulta por item (N+1).
async function buscarPorIds(ids, executor = pool) {
    const lista = [...new Set((ids || []).map(Number).filter(id => Number.isInteger(id) && id > 0))];
    if (!lista.length) return [];

    const [linhas] = await executor.query(
        `${consultarAcervoDetalhado} WHERE i.id_item IN (?)
         ORDER BY i.data_cadastro DESC, i.id_item DESC`,
        [lista]
    );

    return anexarRelacionamentos(linhas.map(montarAcervo), executor);
}

// Retorna somente os itens mais recentes para a página inicial.
async function listarRecentes(limite = 6) {
    const seguro = Math.min(24, Math.max(1, Number.parseInt(limite, 10) || 6));
    const [linhas] = await pool.execute(
        `SELECT i.id_item
         FROM ITEM_ACERVO i
         ORDER BY i.data_cadastro DESC, i.id_item DESC
         LIMIT ?`,
        [seguro]
    );
    return buscarPorIds(linhas.map(linha => linha.id_item));
}

async function listarPagina(pagina = 1, limite = 12, termo = '') {
    const paginaSolicitada = Math.max(1, Number.parseInt(pagina, 10) || 1);
    const limiteSeguro = Math.min(36, Math.max(1, Number.parseInt(limite, 10) || 12));
    const busca = String(termo || '').trim();
    const like = `%${busca}%`;

    const where = `(? = '' OR i.titulo LIKE ? OR COALESCE(i.descricao, '') LIKE ? OR c.nome LIKE ?)`;
    const params = [busca, like, like, like];

    const [contagem] = await pool.execute(
        `SELECT COUNT(*) AS total
         FROM ITEM_ACERVO i
         INNER JOIN CATEGORIA c ON c.id_categoria = i.id_categoria
         WHERE ${where}`,
        params
    );

    const total = Number(contagem[0]?.total || 0);
    const total_paginas = Math.max(1, Math.ceil(total / limiteSeguro));
    const paginaAtual = Math.min(paginaSolicitada, total_paginas);
    const offset = (paginaAtual - 1) * limiteSeguro;

    const [linhas] = await pool.execute(
        `SELECT i.id_item
         FROM ITEM_ACERVO i
         INNER JOIN CATEGORIA c ON c.id_categoria = i.id_categoria
         WHERE ${where}
         ORDER BY i.data_cadastro DESC, i.id_item DESC
         LIMIT ? OFFSET ?`,
        [...params, limiteSeguro, offset]
    );

    return {
        pagina: paginaAtual,
        limite: limiteSeguro,
        offset,
        total,
        total_paginas,
        dados: await buscarPorIds(linhas.map(linha => linha.id_item))
    };
}

// Pesquisa no banco por título, descrição, categoria e dados especializados.
async function buscar(criterios = {}) {
    const termo = String(criterios.termo || '').trim();
    const like = `%${termo}%`;
    const categorias = (criterios.categorias || []).map(Number).filter(id => Number.isInteger(id) && id > 0);
    const colecoes = (criterios.colecoes || []).map(Number).filter(id => Number.isInteger(id) && id > 0);
    const limite = Math.min(50, Math.max(1, Number.parseInt(criterios.limite, 10) || 24));

    const where = [];
    const params = [];

    if (termo) {
        where.push(`(
            i.titulo LIKE ? OR COALESCE(i.descricao, '') LIKE ? OR
            COALESCE(i.origem, '') LIKE ? OR c.nome LIKE ? OR
            EXISTS (
                SELECT 1 FROM DOCUMENTO d
                WHERE d.id_item = i.id_item
                  AND (d.tipo_documento LIKE ? OR COALESCE(d.autor, '') LIKE ?)
            ) OR
            EXISTS (
                SELECT 1 FROM INSTRUMENTO ins
                WHERE ins.id_item = i.id_item
                  AND (ins.tipo_instrumento LIKE ? OR COALESCE(ins.fabricante, '') LIKE ? OR COALESCE(ins.antigo_dono, '') LIKE ?)
            ) OR
            EXISTS (
                SELECT 1 FROM PARTITURA p
                LEFT JOIN MUSICA m ON m.id_musica = p.id_musica
                WHERE p.id_item = i.id_item
                  AND (COALESCE(p.autor, '') LIKE ? OR COALESCE(m.titulo, '') LIKE ? OR COALESCE(m.compositor, '') LIKE ?)
            )
        )`);
        params.push(like, like, like, like, like, like, like, like, like, like, like, like);
    }

    if (categorias.length) {
        where.push('i.id_categoria IN (?)');
        params.push(categorias);
    }

    if (colecoes.length) {
        where.push(`EXISTS (
            SELECT 1 FROM COLECAO_ITEM ci
            WHERE ci.id_item = i.id_item AND ci.id_colecao IN (?)
        )`);
        params.push(colecoes);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [linhas] = await pool.query(
        `SELECT i.id_item
         FROM ITEM_ACERVO i
         INNER JOIN CATEGORIA c ON c.id_categoria = i.id_categoria
         ${whereSql}
         ORDER BY i.data_cadastro DESC, i.id_item DESC
         LIMIT ?`,
        [...params, limite]
    );

    return buscarPorIds(linhas.map(linha => linha.id_item));
}

async function criar(dadosAcervo) {
    const [resultado] = await pool.execute(
        `INSERT INTO ITEM_ACERVO
         (id_categoria, titulo, descricao, origem, data_aquisicao,
          estado_conservacao, status, id_usuario_cadastro)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            dadosAcervo.id_categoria,
            dadosAcervo.titulo,
            dadosAcervo.descricao ?? null,
            dadosAcervo.origem ?? null,
            dadosAcervo.data_aquisicao ?? null,
            dadosAcervo.estado_conservacao ?? null,
            dadosAcervo.status,
            dadosAcervo.id_usuario_cadastro
        ]
    );
    return buscarPorId(resultado.insertId);
}

async function criarNaColecao(dadosAcervo, id_colecao) {
    const conexao = await pool.getConnection();
    let transacaoIniciada = false;
    try {
        await conexao.beginTransaction();
        transacaoIniciada = true;
        const [colecoes] = await conexao.execute(
            `SELECT id_colecao FROM COLECAO WHERE id_colecao = ?`,
            [id_colecao]
        );
        if (!colecoes.length) {
            await conexao.rollback();
            transacaoIniciada = false;
            return null;
        }
        const [resultado] = await conexao.execute(
            `INSERT INTO ITEM_ACERVO
             (id_categoria, titulo, descricao, origem, data_aquisicao,
              estado_conservacao, status, id_usuario_cadastro)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                dadosAcervo.id_categoria,
                dadosAcervo.titulo,
                dadosAcervo.descricao ?? null,
                dadosAcervo.origem ?? null,
                dadosAcervo.data_aquisicao ?? null,
                dadosAcervo.estado_conservacao ?? null,
                dadosAcervo.status,
                dadosAcervo.id_usuario_cadastro
            ]
        );
        const id_item = resultado.insertId;
        await conexao.execute(
            `INSERT INTO COLECAO_ITEM (id_colecao, id_item) VALUES (?, ?)`,
            [id_colecao, id_item]
        );
        await conexao.commit();
        transacaoIniciada = false;
        return { id_item, id_colecao };
    } catch (erro) {
        if (transacaoIniciada) await conexao.rollback();
        throw erro;
    } finally {
        conexao.release();
    }
}

const tiposEspecializados = {
    documento: {
        sql: `INSERT INTO DOCUMENTO (id_item, tipo_documento, autor, data_documento) VALUES (?, ?, ?, ?)`,
        valores: (id, dados) => [id, dados.tipo_documento, dados.autor ?? null, dados.data_documento ?? null]
    },
    instrumento: {
        sql: `INSERT INTO INSTRUMENTO (id_item, tipo_instrumento, fabricante, ano_fabricacao, antigo_dono) VALUES (?, ?, ?, ?, ?)`,
        valores: (id, dados) => [id, dados.tipo_instrumento, dados.fabricante ?? null, dados.ano_fabricacao ?? null, dados.antigo_dono ?? null]
    },
    partitura: {
        sql: `INSERT INTO PARTITURA (id_item, id_musica, autor, ano_criacao, arquivo_url) VALUES (?, ?, ?, ?, ?)`,
        valores: (id, dados) => [id, dados.id_musica, dados.autor ?? null, dados.ano_criacao ?? null, dados.arquivo_url ?? null]
    }
};

async function criarEspecializadoNaColecao(tipo, dadosAcervo, dadosTipo, id_colecao, id_usuario_cadastro) {
    const especializacao = tiposEspecializados[tipo];
    if (!especializacao) throw new Error("Tipo de acervo inválido");

    const conexao = await pool.getConnection();
    let transacaoIniciada = false;
    try {
        await conexao.beginTransaction();
        transacaoIniciada = true;
        const [colecao] = await conexao.execute(
            `SELECT id_colecao FROM COLECAO WHERE id_colecao = ?`,
            [id_colecao]
        );
        if (!colecao.length) {
            await conexao.rollback();
            transacaoIniciada = false;
            return null;
        }
        const [resultado] = await conexao.execute(
            `INSERT INTO ITEM_ACERVO
             (id_categoria, titulo, descricao, origem, data_aquisicao,
              estado_conservacao, status, id_usuario_cadastro)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                dadosAcervo.id_categoria,
                dadosAcervo.titulo,
                dadosAcervo.descricao ?? null,
                dadosAcervo.origem ?? null,
                dadosAcervo.data_aquisicao ?? null,
                dadosAcervo.estado_conservacao ?? null,
                dadosAcervo.status,
                id_usuario_cadastro
            ]
        );
        const id_item = resultado.insertId;
        await conexao.execute(especializacao.sql, especializacao.valores(id_item, dadosTipo));
        await conexao.execute(
            `INSERT INTO COLECAO_ITEM (id_colecao, id_item) VALUES (?, ?)`,
            [id_colecao, id_item]
        );
        await conexao.commit();
        transacaoIniciada = false;
        return { id_item, id_colecao, tipo };
    } catch (erro) {
        if (transacaoIniciada) await conexao.rollback();
        throw erro;
    } finally {
        conexao.release();
    }
}

async function buscarTipoEspecializacao(conexao, id_item) {
    const [linhas] = await conexao.execute(
        `SELECT 'documento' AS tipo FROM DOCUMENTO WHERE id_item = ?
         UNION ALL SELECT 'instrumento' AS tipo FROM INSTRUMENTO WHERE id_item = ?
         UNION ALL SELECT 'partitura' AS tipo FROM PARTITURA WHERE id_item = ?`,
        [id_item, id_item, id_item]
    );
    if (linhas.length > 1) {
        const erro = new Error("O item está cadastrado em mais de uma tabela especializada.");
        erro.statusCode = 409;
        throw erro;
    }
    return linhas[0]?.tipo ?? null;
}

async function atualizarEspecializacao(conexao, tipo, id_item, dados) {
    const config = {
        documento: {
            sql: `UPDATE DOCUMENTO SET tipo_documento = ?, autor = ?, data_documento = ? WHERE id_item = ?`,
            values: [dados.tipo_documento, dados.autor ?? null, dados.data_documento ?? null, id_item]
        },
        instrumento: {
            sql: `UPDATE INSTRUMENTO SET tipo_instrumento = ?, fabricante = ?, ano_fabricacao = ?, antigo_dono = ? WHERE id_item = ?`,
            values: [dados.tipo_instrumento, dados.fabricante ?? null, dados.ano_fabricacao ?? null, dados.antigo_dono ?? null, id_item]
        },
        partitura: {
            sql: `UPDATE PARTITURA SET id_musica = ?, autor = ?, ano_criacao = ?, arquivo_url = ? WHERE id_item = ?`,
            values: [dados.id_musica, dados.autor ?? null, dados.ano_criacao ?? null, dados.arquivo_url ?? null, id_item]
        }
    }[tipo];
    if (!config) throw new Error("Especialização inválida");
    await conexao.execute(config.sql, config.values);
}

async function atualizar(id_item, dadosAcervo, dadosEspecializados = {}, idsColecao) {
    const conexao = await pool.getConnection();
    let transacaoIniciada = false;
    try {
        await conexao.beginTransaction();
        transacaoIniciada = true;

        const [itens] = await conexao.execute(
            `SELECT id_item FROM ITEM_ACERVO WHERE id_item = ? FOR UPDATE`,
            [id_item]
        );
        if (!itens.length) {
            await conexao.rollback();
            transacaoIniciada = false;
            return null;
        }

        const tipoAtual = await buscarTipoEspecializacao(conexao, id_item);
        const tiposEnviados = Object.keys(dadosEspecializados).filter(tipo => dadosEspecializados[tipo] !== undefined);
        if (tiposEnviados.length > 1) {
            const erro = new Error("Envie somente uma especialização por atualização.");
            erro.statusCode = 400;
            throw erro;
        }
        const tipoEnviado = tiposEnviados[0] ?? null;
        if (tipoEnviado && !tipoAtual) {
            const erro = new Error("Este acervo não possui uma especialização cadastrada.");
            erro.statusCode = 409;
            throw erro;
        }
        if (tipoEnviado && tipoEnviado !== tipoAtual) {
            const erro = new Error(`Este item pertence à especialização ${tipoAtual}.`);
            erro.statusCode = 409;
            throw erro;
        }

        await conexao.execute(
            `UPDATE ITEM_ACERVO
             SET id_categoria = ?, titulo = ?, descricao = ?, origem = ?,
                 data_aquisicao = ?, estado_conservacao = ?, status = ?
             WHERE id_item = ?`,
            [
                dadosAcervo.id_categoria,
                dadosAcervo.titulo,
                dadosAcervo.descricao ?? null,
                dadosAcervo.origem ?? null,
                dadosAcervo.data_aquisicao ?? null,
                dadosAcervo.estado_conservacao ?? null,
                dadosAcervo.status,
                id_item
            ]
        );

        if (tipoEnviado) {
            await atualizarEspecializacao(conexao, tipoEnviado, id_item, dadosEspecializados[tipoEnviado]);
        }

        if (idsColecao !== undefined) {
            if (!Array.isArray(idsColecao)) {
                const erro = new Error("ids_colecao precisa ser uma lista de IDs.");
                erro.statusCode = 400;
                throw erro;
            }
            const ids = [...new Set(idsColecao.map(Number))];
            if (ids.some(id => !Number.isInteger(id) || id < 1)) {
                const erro = new Error("A lista de coleções contém um ID inválido.");
                erro.statusCode = 400;
                throw erro;
            }
            if (ids.length) {
                const [validas] = await conexao.query(
                    `SELECT id_colecao FROM COLECAO WHERE id_colecao IN (?)`,
                    [ids]
                );
                if (validas.length !== ids.length) {
                    const erro = new Error("Uma ou mais coleções selecionadas não existem.");
                    erro.statusCode = 400;
                    throw erro;
                }
            }
            await conexao.execute(`DELETE FROM COLECAO_ITEM WHERE id_item = ?`, [id_item]);
            for (const id_colecao of ids) {
                await conexao.execute(
                    `INSERT INTO COLECAO_ITEM (id_colecao, id_item) VALUES (?, ?)`,
                    [id_colecao, id_item]
                );
            }
        }

        await conexao.commit();
        transacaoIniciada = false;
        const [atualizados] = await conexao.execute(
            `${consultarAcervoDetalhado} WHERE i.id_item = ?`,
            [id_item]
        );
        if (!atualizados.length) return null;
        const [itemAtualizado] = await anexarRelacionamentos(
            [montarAcervo(atualizados[0])],
            conexao
        );
        return itemAtualizado;
    } catch (erro) {
        if (transacaoIniciada) await conexao.rollback();
        if (erro.code === "ER_NO_REFERENCED_ROW_2") {
            erro.statusCode = 400;
            erro.message = "A categoria, música ou coleção informada não existe. Confira os IDs enviados.";
        }
        throw erro;
    } finally {
        conexao.release();
    }
}

async function remover(id_item) {
    const conexao = await pool.getConnection();
    let transacaoIniciada = false;

    try {
        await conexao.beginTransaction();
        transacaoIniciada = true;

        const [itens] = await conexao.execute(
            `SELECT id_item
             FROM ITEM_ACERVO
             WHERE id_item = ?
             FOR UPDATE`,
            [id_item]
        );

        if (!itens.length) {
            await conexao.rollback();
            transacaoIniciada = false;
            return false;
        }

        // Apagar primeiro todas as tabelas filhas conhecidas.
        await conexao.execute(`DELETE FROM MIDIA WHERE id_item = ?`, [id_item]);
        await conexao.execute(`DELETE FROM COLECAO_ITEM WHERE id_item = ?`, [id_item]);
        await conexao.execute(`DELETE FROM DOCUMENTO WHERE id_item = ?`, [id_item]);
        await conexao.execute(`DELETE FROM INSTRUMENTO WHERE id_item = ?`, [id_item]);
        await conexao.execute(`DELETE FROM PARTITURA WHERE id_item = ?`, [id_item]);

        // Confirmar que as dependências conhecidas realmente foram removidas.
        const [dependencias] = await conexao.execute(
            `SELECT
                (SELECT COUNT(*) FROM MIDIA WHERE id_item = ?) AS midias,
                (SELECT COUNT(*) FROM COLECAO_ITEM WHERE id_item = ?) AS colecoes,
                (SELECT COUNT(*) FROM DOCUMENTO WHERE id_item = ?) AS documentos,
                (SELECT COUNT(*) FROM INSTRUMENTO WHERE id_item = ?) AS instrumentos,
                (SELECT COUNT(*) FROM PARTITURA WHERE id_item = ?) AS partituras`,
            [id_item, id_item, id_item, id_item, id_item]
        );

        const restantes = Object.values(dependencias[0]).some(
            quantidade => Number(quantidade) > 0
        );

        if (restantes) {
            const erro = new Error(
                'Não foi possível remover todas as relações do item. Nenhum dado foi excluído.'
            );
            erro.statusCode = 409;
            erro.detalhes = dependencias[0];
            throw erro;
        }

        const [resultado] = await conexao.execute(
            `DELETE FROM ITEM_ACERVO WHERE id_item = ?`,
            [id_item]
        );

        if (!resultado.affectedRows) {
            const erro = new Error('O item não foi encontrado para exclusão.');
            erro.statusCode = 404;
            throw erro;
        }

        await conexao.commit();
        transacaoIniciada = false;
        return true;

    } catch (erro) {
        if (transacaoIniciada) {
            await conexao.rollback();
            transacaoIniciada = false;
        }

        if (erro.code === 'ER_ROW_IS_REFERENCED_2') {
            erro.statusCode = 409;
            erro.message =
                'Ainda existe uma tabela relacionada a este item. A exclusão foi cancelada para preservar os dados.';
        }

        throw erro;

    } finally {
        conexao.release();
    }
}

module.exports = {
    listar,
    listarRecentes,
    listarPagina,
    buscar,
    buscarPorIds,
    buscarPorId,
    criar,
    criarNaColecao,
    criarEspecializadoNaColecao,
    atualizar,
    remover
};
