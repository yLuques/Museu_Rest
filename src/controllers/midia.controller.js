const midiaRepository = require('../repositories/midia.repository');

async function listar(req, res, next) {
    try {
        const midias = await midiaRepository.listar();
        return res.json({ total: midias.length, dados: midias });
    } catch (erro) { return next(erro); }
}

async function buscarPorId(req, res, next) {
    try {
        const id_midia = Number(req.params.id_midia);
        const midia = await midiaRepository.buscarPorId(id_midia);
        if (!midia) return res.status(404).json({ erro: 'Mídia não encontrada' });
        return res.json(midia);
    } catch (erro) { return next(erro); }
}

async function criar(req, res, next) {
    try {
        const midia = await midiaRepository.criar(req.body, Number(req.params.id_item));
        return res.status(201).json({ mensagem: 'Mídia cadastrada com sucesso', dados: midia });
    } catch (erro) { return next(erro); }
}

async function atualizar(req, res, next) {
    try {
        const id_midia = Number(req.params.id_midia);
        const midia = await midiaRepository.atualizar(id_midia, req.body);
        if (!midia) return res.status(404).json({ erro: 'Mídia não encontrada para alteração' });
        return res.json({ mensagem: 'Mídia atualizada com sucesso', dados: midia });
    } catch (erro) { return next(erro); }
}

async function remover(req, res, next) {
    try {
        const removida = await midiaRepository.remover(Number(req.params.id_midia));
        if (!removida) return res.status(404).json({ erro: 'Mídia não encontrada' });
        return res.status(204).send();
    } catch (erro) { return next(erro); }
}

module.exports = { listar, buscarPorId, criar, atualizar, remover };
