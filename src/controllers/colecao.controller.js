const colecaoRepository = require("../repositories/colecao.repository");

async function listar(req, res, next) {
    try {
        const dados = await colecaoRepository.listar();
        return res.json({ total: dados.length, dados });
    } catch (erro) { return next(erro); }
}

async function listaritem(req, res, next) {
    try {
        const dados = await colecaoRepository.listaritem();
        return res.json({ total: dados.length, dados });
    } catch (erro) { return next(erro); }
}

async function listarItens(req, res, next) {
    try {
        const resultado = await colecaoRepository.listarItens(
            Number(req.params.id_colecao),
            req.query.termo || "",
            req.query.pagina || 1,
            req.query.limite || 9
        );
        if (!resultado) return res.status(404).json({ erro: "Coleção não encontrada" });
        return res.json(resultado);
    } catch (erro) { return next(erro); }
}

async function buscarPorId(req, res, next) {
    try {
        const dados = await colecaoRepository.buscarPorId(Number(req.params.id_colecao));
        if (!dados) return res.status(404).json({ erro: "Coleção não encontrada" });
        return res.json(dados);
    } catch (erro) { return next(erro); }
}

async function buscarIdC(req, res, next) {
    try {
        const dados = await colecaoRepository.buscarIdC(Number(req.params.id_item));
        return res.json({ total: dados.length, dados });
    } catch (erro) { return next(erro); }
}

async function criar(req, res, next) {
    try {
        const dados = await colecaoRepository.criar(req.body);
        return res.status(201).json({ mensagem: "Coleção cadastrada com sucesso", dados });
    } catch (erro) {
        if (erro.code === "ER_DUP_ENTRY") return res.status(409).json({ erro: "Já existe uma coleção com esse título." });
        return next(erro);
    }
}

async function atualizar(req, res, next) {
    try {
        const dados = await colecaoRepository.atualizar(Number(req.params.id_colecao), req.body);
        if (!dados) return res.status(404).json({ erro: "Coleção não encontrada" });
        return res.json({ mensagem: "Coleção atualizada com sucesso", dados });
    } catch (erro) { return next(erro); }
}

async function remover(req, res, next) {
    try {
        const removida = await colecaoRepository.remover(Number(req.params.id_colecao));
        if (!removida) return res.status(404).json({ erro: "Coleção não encontrada" });
        return res.status(204).send();
    } catch (erro) { return next(erro); }
}

async function removerAssociacao(req, res, next) {
    try {
        const removida = await colecaoRepository.removerAssociacao(
            Number(req.params.id_colecao), Number(req.params.id_item)
        );
        if (!removida) return res.status(404).json({ erro: "Associação não encontrada" });
        return res.status(204).send();
    } catch (erro) { return next(erro); }
}

module.exports = { listar, listaritem, listarItens, buscarPorId, buscarIdC, criar, atualizar, remover, removerAssociacao };
