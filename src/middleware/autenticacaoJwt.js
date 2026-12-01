const jwt = require('jsonwebtoken')
const chaveJWT = process.env.JWT_SECRET
const usuariosRepository = require('../repositories/usuarios.repository')

async function autenticarJwt(req, res, next) {
    const partesJwt = (req.get('Authorization') || '')
        .split(' ')
    if (partesJwt.length !== 2 ||
        partesJwt[0].toLowerCase() !== 'bearer' ||
        !partesJwt[1]) {
        return res.status(401).json({ erro: 'Informe o token no formato Bearer' })
    }
    //se passou o JWT, iremos validá-lo
    try {
        const payload = jwt.verify(partesJwt[1], chaveJWT, { algorithms: ['HS256'] })
        //Verificamos os tipos de retorno do token
        if (typeof payload.sub !== 'string' || typeof payload.exp !== 'number') {
            return res.status(401).json({ erro: 'Token inválido ou expirado' })
        }
        //Obtemos os dados do usuário que está no payload
        const usuario = await usuariosRepository.buscarPorId(payload.sub)
        if (!usuario) {
            return res.status(401).json({ erro: 'Usuário inexistente ou inativo' })
        }
        req.usuario = usuario //insere na requisição o objeto
        return next() //vai para o próximo
    } catch (erro) {
        if (erro.name === 'JsonWebTokenError' ||
            erro.name === 'TokenExpiredError' ||
            erro.name === 'NotBeforeError') {
            return res.status(401).json({ erro: 'Token inválido ou expirado' })
        }
        return next(erro)
    }
}
module.exports = {autenticarJwt}