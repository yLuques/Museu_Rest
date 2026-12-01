const categoriaRepository = require("../repositories/categoria.repository");

async function listar(req, res, next) {
    try {
        const dados = await categoriaRepository.listar();
        return res.json({ total: dados.length, dados });
    } catch (erro) { return next(erro); }
}

async function buscarPorId(req, res, next) {
    try {
        const dados = await categoriaRepository.buscarPorId(Number(req.params.id_categoria));
        if (!dados) return res.status(404).json({ erro: "Categoria não encontrada" });
        return res.json(dados);
    } catch (erro) { return next(erro); }
}

async function listarItens(req, res, next) {
    try {
        const pagina = Math.max(1, Number.parseInt(req.query.pagina || "1", 10) || 1);
        const limite = Math.min(6, Math.max(1, Number.parseInt(req.query.limite || "6", 10) || 6));
        const dados = await categoriaRepository.listarItensPorCategoria(
            Number(req.params.id_categoria), pagina, limite, req.query.termo || ""
        );
        if (!dados) return res.status(404).json({ erro: "Categoria não encontrada" });
        return res.json(dados);
    } catch (erro) { return next(erro); }
}

async function criar(req, res, next) {
    try {
        const dados = await categoriaRepository.criar(req.body);
        return res.status(201).json({ mensagem: "Categoria cadastrada com sucesso", dados });
    } catch (erro) {
        if (erro.code === "ER_DUP_ENTRY") return res.status(409).json({ erro: "Já existe uma categoria com esse nome." });
        return next(erro);
    }
}

async function atualizar(req, res, next) {
    try {
        const dados = await categoriaRepository.atualizar(Number(req.params.id_categoria), req.body);
        if (!dados) return res.status(404).json({ erro: "Categoria não encontrada" });
        return res.json({ mensagem: "Categoria atualizada com sucesso", dados });
    } catch (erro) {
        if (erro.code === "ER_DUP_ENTRY") return res.status(409).json({ erro: "Já existe uma categoria com esse nome." });
        return next(erro);
    }
}

async function remover(req, res, next) {
    try {
        const removida = await categoriaRepository.remover(Number(req.params.id_categoria));
        if (!removida) return res.status(404).json({ erro: "Categoria não encontrada" });
        return res.status(204).send();
    } catch (erro) {
        if (erro.statusCode) return res.status(erro.statusCode).json({ erro: erro.message, detalhes: erro.detalhes });
        return next(erro);
    }
}

module.exports = { listar, buscarPorId, listarItens, criar, atualizar, remover };
