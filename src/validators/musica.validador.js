const { body } = require("express-validator");

const validarMusicas = [
    body("titulo")
        .exists({ checkFalsy: true })
        .withMessage("O título é obrigatório")
        .bail()
        .isString()
        .trim()
        .notEmpty()
        .isLength({ max: 150 })
        .withMessage("O título deve ter no máximo 150 caracteres"),

    body("compositor")
        .optional({ nullable: true })
        .isString()
        .isLength({ max: 150 })
        .withMessage("O compositor deve ter no máximo 150 caracteres"),

    body("ano_composicao")
        .optional({ nullable: true })
        .isInt({ min: 0, max: 9999 })
        .withMessage("O ano de composição deve ser um ano válido")
        .toInt(),

    body("descricao")
        .optional({ nullable: true })
        .isString()
        .isLength({ max: 300 })
        .withMessage("A descrição deve ter no máximo 300 caracteres")
];

module.exports = { validarMusicas };
