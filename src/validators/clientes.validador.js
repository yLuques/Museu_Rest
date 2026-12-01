const { body, param} = require('express-validator')
const tiposClientes = ['PF', 'PJ']

const validarCliente = [
    body('tipo')
    .exists({checkFalsy: true})
    .withMessage('O tipo do cliente é obrigatório!')
    .bail()
    .isIn(tiposClientes)
    .withMessage('o Tipo de ser PF ou PJ'),

    body('nome')
    .exists({checkFalsy:true})
    .withMessage('O Nome do cliente é obrigatrio')
    .trim()
    .isLength({min:3, max:100})
    .withMessage('o nome deve ter entre 3 a 100 caracteres'),

     body('email')
    .exists({checkFalsy: true})
    .withMessage('O email é obrigatório')
    .bail()
    .trim()
    .isEmail()
    .withMessage('Informe um e-mail válido'),

    body('telefone')
    .exists({checkFalsy: true})
    .withMessage('Telefone é obrigatorio')
    .bail()
    .isLength({min:10,max:11})
    .withMessage('O telefone precisa ter ddd e 10 ou 11 digitos'),


    body('ativo')
    .optional()
    .isBoolean()
    .withMessage("O campo ativo deve ser verdadeiro ou falso")
    .toBoolean(),


    body("data_nascimento")
    .if(body('tipo').equals('PF'))
        .exists({checkFalsy:true})
    .withMessage('A data de nascimento é obrigatoria para pessoa fisica')
    .bail()
    .isISO8601({strict:true,strictSeparator:true})
    .withMessage("Use uma data valida no formato AAAA-MM-DD"),

    
    body('limite_credito')
    .optional()
    .isFloat({min:0, max:999999.99})
    .withMessage('O limite de credito deve ser um valor positivo e meno que 1 milhão')
    .toFloat()
]

module.exports = {validarCliente}