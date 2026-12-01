const { body, param } = require("express-validator");

const validarEmail = () => body("email").isString().bail().trim().isLength({ max: 150 }).isEmail().withMessage("Informe um e-mail válido").bail().toLowerCase();
const validarNome = () => body("nome").isString().bail().trim().notEmpty().withMessage("O nome é obrigatório").isLength({ max: 100 }).withMessage("O nome deve ter no máximo 100 caracteres");
const validarSenha = (opcional = false) => {
    const regra = body("senha_usuario");
    if (opcional) regra.optional();
    return regra.isString().withMessage("Informe uma senha em texto").bail().isLength({ min: 8 }).withMessage("A senha deve ter pelo menos 8 caracteres").bail().custom(senha => Buffer.byteLength(senha, "utf8") <= 72).withMessage("A senha deve ter no máximo 72 bytes");
};

const validarLogin = [validarEmail(), validarSenha()];
const validarCriacaoUsuario = [validarNome(), validarEmail(), validarSenha()];
const validarAtualizacaoUsuario = [
    body().custom(dados => {
        const campos = ["nome", "email", "senha_usuario"];
        if (!campos.some(campo => dados[campo] !== undefined)) throw new Error("Informe ao menos um campo para atualizar.");
        return true;
    }),
    body("nome").optional().isString().bail().trim().notEmpty().isLength({ max: 100 }).withMessage("Nome inválido"),
    body("email").optional().isString().bail().trim().isEmail().isLength({ max: 150 }).withMessage("E-mail inválido").bail().toLowerCase(),
    validarSenha(true)
];
const validarIdUsuario = [param("id_usuario").isUUID().withMessage("Informe um UUID válido")];

module.exports = { validarLogin, validarCriacaoUsuario, validarAtualizacaoUsuario, validarIdUsuario };
