
const acervoRepository = require("../repositories/acervo.repository");


// Listar acervos
async function listar(req, res, next) {

    try {

        const acervos = await acervoRepository.listar();

        return res.json({
            total: acervos.length,
            dados: acervos
        });

    } catch (erro) {
        return next(erro);
    }
}

// Itens recentes para a página inicial, sem carregar o acervo inteiro.
async function listarRecentes(req, res, next) {
    try {
        const limite = Math.min(24, Math.max(1, Number.parseInt(req.query.limite || '6', 10) || 6));
        const dados = await acervoRepository.listarRecentes(limite);
        return res.json({ total: dados.length, dados });
    } catch (erro) {
        return next(erro);
    }
}

async function listarPagina(req, res, next) {
    try {
        const resultado = await acervoRepository.listarPagina(
            req.query.pagina || 1,
            req.query.limite || 12,
            req.query.termo || ''
        );
        return res.json(resultado);
    } catch (erro) {
        return next(erro);
    }
}

// Pesquisa rápida executada no MySQL.
async function buscar(req, res, next) {
    try {
        const parseIds = value => String(value || '')
            .split(',')
            .map(item => Number(item.trim()))
            .filter(id => Number.isInteger(id) && id > 0);

        const dados = await acervoRepository.buscar({
            termo: req.query.q || '',
            categorias: parseIds(req.query.categorias),
            colecoes: parseIds(req.query.colecoes),
            limite: req.query.limite || 24
        });

        return res.json({ total: dados.length, dados });
    } catch (erro) {
        return next(erro);
    }
}


// Buscar acervo por ID
async function buscarPorId(req, res, next) {

    try {

        const id_item = Number(req.params.id_item);

        const acervo = await acervoRepository.buscarPorId(id_item);

        if (!acervo) {
            return res.status(404).json({
                erro: "Acervo não encontrado"
            });
        }

        return res.json(acervo);

    } catch (erro) {
        return next(erro);
    }
}


// Criar acervo simples
async function criar(req, res, next) {

    try {

        const dadosAcervo = {
            ...req.body,
            id_usuario_cadastro: req.usuario.id_usuario
        };

        const acervo = await acervoRepository.criar(dadosAcervo);

        return res.status(201).json({
            mensagem: "Acervo cadastrado com sucesso",
            dados: acervo
        });

    } catch (erro) {
        return next(erro);
    }
}


// Criar acervo associado a uma coleção
async function criarNaColecao(req, res, next) {

    try {

        const id_colecao = Number(req.params.id_colecao);

        const dadosAcervo = {
            ...req.body,
            id_usuario_cadastro: req.usuario.id_usuario
        };

        const resultado = await acervoRepository.criarNaColecao(
            dadosAcervo,
            id_colecao
        );

        if (!resultado) {
            return res.status(404).json({
                erro: "Coleção não encontrada"
            });
        }

        return res.status(201).json({
            mensagem: "Acervo criado e associado à coleção com sucesso",
            dados: resultado
        });

    } catch (erro) {
        return next(erro);
    }
}


// Criar documento, instrumento ou partitura na coleção
function criarHandlerEspecializado(tipo) {

    return async (req, res, next) => {

        try {

            const id_colecao = Number(req.params.id_colecao);

            const dadosAcervo = req.body.acervo;
            const dadosTipo = req.body[tipo];

            const id_usuario_cadastro = req.usuario.id_usuario;

            const resultado =
                await acervoRepository.criarEspecializadoNaColecao(
                    tipo,
                    dadosAcervo,
                    dadosTipo,
                    id_colecao,
                    id_usuario_cadastro
                );

            if (!resultado) {
                return res.status(404).json({
                    erro: "Coleção não encontrada"
                });
            }

            return res.status(201).json({
                mensagem: `${tipo} cadastrado e associado à coleção com sucesso`,
                dados: resultado
            });

        } catch (erro) {
            return next(erro);
        }
    };
}


// Controllers específicos para criação
const criarDocumentoNaColecao =
    criarHandlerEspecializado("documento");

const criarInstrumentoNaColecao =
    criarHandlerEspecializado("instrumento");

const criarPartituraNaColecao =
    criarHandlerEspecializado("partitura");


// Atualizar acervo e especialização
async function atualizar(req, res, next) {

    try {

        const id_item = Number(req.params.id_item);

        const dadosAcervo = req.body.acervo;

        // Reunir somente as especializações enviadas
        const dadosEspecializados = {};

        if (req.body.documento !== undefined) {
            dadosEspecializados.documento = req.body.documento;
        }

        if (req.body.instrumento !== undefined) {
            dadosEspecializados.instrumento = req.body.instrumento;
        }

        if (req.body.partitura !== undefined) {
            dadosEspecializados.partitura = req.body.partitura;
        }

        const acervo = await acervoRepository.atualizar(
            id_item,
            dadosAcervo,
            dadosEspecializados,
            req.body.ids_colecao
        );

        if (!acervo) {
            return res.status(404).json({
                erro: "Acervo não encontrado para atualização"
            });
        }

        return res.json({
            mensagem: "Acervo e especialização atualizados com sucesso",
            dados: acervo
        });

    } catch (erro) {

        if (erro.statusCode) {
            return res.status(erro.statusCode).json({
                erro: erro.message
            });
        }

        return next(erro);
    }
}


// Excluir acervo e especialização
async function remover(req, res, next) {

    try {

        const id_item = Number(req.params.id_item);
        console.log("ID DO ITEM A SER EXCLUÍDO (controller):", id_item);
        const acervoRemovido = await acervoRepository.remover(id_item);

        if (!acervoRemovido) {
            return res.status(404).json({
                erro: "Acervo não encontrado"
            });
        }

        return res.status(204).send();

    } catch (erro) {
        if (erro.statusCode) {
            return res.status(erro.statusCode).json({
                erro: erro.message,
                detalhes: erro.detalhes || undefined
            });
        }
        return next(erro);
    }
}


module.exports = {
    listar,
    listarRecentes,
    listarPagina,
    buscar,
    buscarPorId,
    criar,
    criarNaColecao,
    criarDocumentoNaColecao,
    criarInstrumentoNaColecao,
    criarPartituraNaColecao,
    atualizar,
    remover
};
