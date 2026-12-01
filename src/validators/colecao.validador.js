const { body, param } = require("express-validator");

const validarColecao = [
    body("titulo")
        .isString()
        .bail()
        .trim()
        .notEmpty()
        .withMessage("O título é obrigatório")
        .isLength({ max: 150 })
        .withMessage("O título deve ter no máximo 150 caracteres"),
    body("descricao")
        .optional({ nullable: true })
        .isString()
        .withMessage("A descrição deve ser um texto"),
    body("imagem_url")
        .optional({ nullable: true, checkFalsy: true })
        .isLength({ max: 500 })
        .withMessage("A URL da capa deve ter no máximo 500 caracteres")
        .bail()
        .isURL({ protocols: ["http", "https"], require_protocol: true })
        .withMessage("Informe uma URL pública válida para a capa")
];

const validarIdColecao = [
    param("id_colecao")
        .isInt({ min: 1 })
        .withMessage("Informe um ID de coleção válido")
        .toInt()
];

module.exports = { validarColecao, validarIdColecao };
