const { body, param } = require("express-validator");

const validarCategorias = [
    body("nome")
        .isString()
        .bail()
        .trim()
        .notEmpty()
        .withMessage("O nome da categoria é obrigatório")
        .isLength({ max: 100 })
        .withMessage("O nome deve ter no máximo 100 caracteres"),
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

const validarIdCategoria = [
    param("id_categoria")
        .isInt({ min: 1 })
        .withMessage("Informe um ID de categoria válido")
        .toInt()
];

module.exports = { validarCategorias, validarIdCategoria };
