const bcrypt = require("bcryptjs");
const usuariosRepository = require("../repositories/usuarios.repository");

async function listar(req, res, next) {
    try {
        const dados = await usuariosRepository.listar();
        return res.json({ total: dados.length, dados });
    } catch (erro) { return next(erro); }
}

async function buscarPorId(req, res, next) {
    try {
        const usuario = await usuariosRepository.buscarPorId(req.params.id_usuario);
        if (!usuario) return res.status(404).json({ erro: "Usuário não encontrado" });
        return res.json(usuario);
    } catch (erro) { return next(erro); }
}

async function criar(req, res, next) {
    try {
        const senha = await bcrypt.hash(req.body.senha_usuario, 12);
        const usuario = await usuariosRepository.criar({
            nome: req.body.nome,
            email: req.body.email,
            senha
        });
        return res.status(201).json({ mensagem: "Usuário criado com sucesso", dados: usuario });
    } catch (erro) {
        if (erro.code === "ER_DUP_ENTRY") return res.status(409).json({ erro: "Este e-mail já está cadastrado." });
        return next(erro);
    }
}

async function atualizar(req, res, next) {
    try {
        const dados = {};
        if (req.body.nome !== undefined) dados.nome = req.body.nome;
        if (req.body.email !== undefined) dados.email = req.body.email;
        if (req.body.senha_usuario !== undefined) dados.senha_usuario = await bcrypt.hash(req.body.senha_usuario, 12);
        const usuario = await usuariosRepository.atualizar(req.params.id_usuario, dados);
        if (!usuario) return res.status(404).json({ erro: "Usuário não encontrado" });
        return res.json({ mensagem: "Usuário atualizado com sucesso", dados: usuario });
    } catch (erro) {
        if (erro.code === "ER_DUP_ENTRY") return res.status(409).json({ erro: "Este e-mail já está sendo utilizado por outro usuário." });
        return next(erro);
    }
}

async function remover(req, res, next) {
    try {
        const removido = await usuariosRepository.remover(req.params.id_usuario);
        if (!removido) return res.status(404).json({ erro: "Usuário não encontrado" });
        return res.status(204).send();
    } catch (erro) {
        if (erro.statusCode) return res.status(erro.statusCode).json({ erro: erro.message, detalhes: erro.detalhes });
        return next(erro);
    }
}

module.exports = { criar, buscarPorId, listar, remover, atualizar };
