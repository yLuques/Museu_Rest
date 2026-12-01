const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const chaveJWT = process.env.JWT_SECRET || null;
const usuariosRepository = require("../repositories/usuarios.repository");

async function login(req, res, next) {
    try {
        if (!chaveJWT) return res.status(500).json({ erro: "JWT_SECRET não está configurado no ambiente." });
        const usuario = await usuariosRepository.buscarParaLogin(req.body.email);
        const senhaCorreta = usuario && await bcrypt.compare(req.body.senha_usuario, usuario.senha_usuario);
        if (!senhaCorreta) return res.status(401).json({ erro: "E-mail ou senha inválidos" });
        const token = jwt.sign({}, chaveJWT, {
            subject: usuario.id_usuario,
            algorithm: "HS256",
            expiresIn: process.env.JWT_EXPIRES_IN || "1h"
        });
        return res.json({ token, tipo: "Bearer" });
    } catch (erro) { return next(erro); }
}

function me(req, res) {
    return res.json({
        id_usuario: req.usuario.id_usuario,
        nome: req.usuario.nome,
        email: req.usuario.email
    });
}

module.exports = { login, me };
