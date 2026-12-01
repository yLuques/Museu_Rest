
const { body, param } = require("express-validator");

const tiposAcervo = ["Disponível", "Indisponível"];


// Validação dos dados gerais para criação em coleção
const validarBaseColecao = [

    body("acervo")
        .isObject()
        .withMessage("Informe os dados gerais do acervo"),

    body("acervo.id_categoria")
        .exists({ checkFalsy: true })
        .withMessage("A categoria é obrigatória")
        .bail()
        .isInt({ min: 1 })
        .withMessage("Informe uma categoria válida")
        .toInt(),

    body("acervo.titulo")
        .isString()
        .withMessage("O título deve ser um texto")
        .bail()
        .trim()
        .notEmpty()
        .withMessage("O título é obrigatório")
        .isLength({ max: 200 })
        .withMessage("O título deve ter no máximo 200 caracteres"),

    body("acervo.descricao")
        .optional({ nullable: true })
        .isString(),

    body("acervo.origem")
        .optional({ nullable: true })
        .isLength({ max: 200 }),

    body("acervo.data_aquisicao")
        .optional({ nullable: true })
        .isISO8601({
            strict: true,
            strictSeparator: true
        })
        .withMessage("Informe uma data válida"),

    body("acervo.estado_conservacao")
        .optional({ nullable: true })
        .isLength({ max: 50 }),

    body("acervo.status")
        .isIn(tiposAcervo)
        .withMessage("Status inválido")
];


// Validação para documento
const validarDocumentoColecao = [

    ...validarBaseColecao,

    body("documento")
        .isObject()
        .withMessage("Informe os dados do documento"),

    body("documento.tipo_documento")
        .isString()
        .withMessage("O tipo do documento é obrigatório")
        .bail()
        .trim()
        .notEmpty()
        .isLength({ max: 50 }),

    body("documento.autor")
        .optional({ nullable: true })
        .isString()
        .isLength({ max: 150 }),

    body("documento.data_documento")
        .optional({ nullable: true })
        .isISO8601({
            strict: true,
            strictSeparator: true
        })
];


// Validação para instrumento
const validarInstrumentoColecao = [

    ...validarBaseColecao,

    body("instrumento")
        .isObject()
        .withMessage("Informe os dados do instrumento"),

    body("instrumento.tipo_instrumento")
        .isString()
        .withMessage("O tipo do instrumento é obrigatório")
        .bail()
        .trim()
        .notEmpty()
        .isLength({ max: 100 }),

    body("instrumento.fabricante")
        .optional({ nullable: true })
        .isString()
        .isLength({ max: 150 }),

    body("instrumento.ano_fabricacao")
        .optional({ nullable: true })
        .isInt({ min: 0, max: 32767 })
        .withMessage("Ano de fabricação inválido")
        .toInt(),

    body("instrumento.antigo_dono")
        .optional({ nullable: true })
        .isString()
        .isLength({ max: 150 })
];


// Validação para partitura
const validarPartituraColecao = [

    ...validarBaseColecao,

    body("partitura")
        .isObject()
        .withMessage("Informe os dados da partitura"),

    body("partitura.id_musica")
        .exists({ checkFalsy: true })
        .withMessage("A música é obrigatória")
        .bail()
        .isInt({ min: 1 })
        .withMessage("Informe um ID de música válido")
        .toInt(),

    body("partitura.autor")
        .optional({ nullable: true })
        .isString()
        .isLength({ max: 150 }),

    body("partitura.ano_criacao")
        .optional({ nullable: true })
        .isInt({ min: 0, max: 2147483647 })
        .withMessage("Ano de criação inválido")
        .toInt(),

    body("partitura.arquivo_url")
        .optional({ nullable: true })
        .isString()
        .isLength({ max: 500 })
];


// Validação do cadastro simples
const validarAcervo = [

    body("status")
        .exists({ checkFalsy: true })
        .withMessage("O status do acervo é obrigatório")
        .bail()
        .isIn(tiposAcervo)
        .withMessage("O status deve ser Disponível ou Indisponível"),

    body("id_categoria")
        .exists({ checkFalsy: true })
        .withMessage("A categoria é obrigatória")
        .bail()
        .isInt({ min: 1 })
        .withMessage("Informe um ID de categoria válido")
        .toInt(),

    body("titulo")
        .exists({ checkFalsy: true })
        .withMessage("O título é obrigatório")
        .bail()
        .isString()
        .trim()
        .notEmpty()
        .isLength({ max: 200 }),

    body("descricao")
        .optional({ nullable: true })
        .isString(),

    body("origem")
        .optional({ nullable: true })
        .isString()
        .isLength({ max: 200 }),

    body("data_aquisicao")
        .optional({ nullable: true })
        .isISO8601({
            strict: true,
            strictSeparator: true
        })
        .withMessage("Use uma data válida no formato AAAA-MM-DD"),

    body("estado_conservacao")
        .optional({ nullable: true })
        .isString()
        .isLength({ max: 50 })
];


// Validar ID do item
const validarIdItem = [

    param("id_item")
        .isInt({ min: 1 })
        .withMessage("Informe um ID de acervo válido")
        .toInt()
];


// Validação da atualização
const validarAtualizacaoAcervo = [

    // Dados gerais
    body("acervo")
        .isObject()
        .withMessage("Envie os dados gerais dentro de acervo"),

    body("acervo.id_categoria")
        .isInt({ min: 1 })
        .withMessage("Informe uma categoria válida")
        .toInt(),

    body("acervo.titulo")
        .isString()
        .withMessage("O título deve ser um texto")
        .bail()
        .trim()
        .notEmpty()
        .withMessage("O título é obrigatório")
        .isLength({ max: 200 }),

    body("acervo.descricao")
        .optional({ nullable: true })
        .isString(),

    body("acervo.origem")
        .optional({ nullable: true })
        .isString()
        .isLength({ max: 200 }),

    body("acervo.data_aquisicao")
        .optional({ nullable: true })
        .isISO8601({
            strict: true,
            strictSeparator: true
        })
        .withMessage("Informe uma data válida"),

    body("acervo.estado_conservacao")
        .optional({ nullable: true })
        .isString()
        .isLength({ max: 50 }),

    body("acervo.status")
        .isIn(tiposAcervo)
        .withMessage("Status inválido"),

    // Verificar se foi enviada somente uma especialização
    body().custom((dados) => {

        const tipos = [
            "documento",
            "instrumento",
            "partitura"
        ];

        const enviados = tipos.filter(
            tipo => dados?.[tipo] !== undefined
        );

        if (enviados.length > 1) {
            throw new Error(
                "Envie somente uma especialização por atualização"
            );
        }

        for (const tipo of enviados) {

            const especificos = dados[tipo];

            if (
                !especificos ||
                typeof especificos !== "object" ||
                Array.isArray(especificos)
            ) {
                throw new Error(
                    `Os dados de ${tipo} devem ser enviados como objeto`
                );
            }
        }

        return true;
    }),

    // Campos de DOCUMENTO
    body("documento.tipo_documento")
        .if((value, { req }) => req.body.documento !== undefined)
        .isString()
        .withMessage("O tipo do documento é obrigatório")
        .bail()
        .trim()
        .notEmpty()
        .isLength({ max: 50 }),

    body("documento.autor")
        .optional({ nullable: true })
        .isString()
        .isLength({ max: 150 }),

    body("documento.data_documento")
        .optional({ nullable: true })
        .isISO8601({
            strict: true,
            strictSeparator: true
        }),

    // Campos de INSTRUMENTO
    body("instrumento.tipo_instrumento")
        .if((value, { req }) => req.body.instrumento !== undefined)
        .isString()
        .withMessage("O tipo do instrumento é obrigatório")
        .bail()
        .trim()
        .notEmpty()
        .isLength({ max: 100 }),

    body("instrumento.fabricante")
        .optional({ nullable: true })
        .isString()
        .isLength({ max: 150 }),

    body("instrumento.ano_fabricacao")
        .optional({ nullable: true })
        .isInt({ min: 0, max: 32767 })
        .withMessage("Ano de fabricação inválido")
        .toInt(),

    body("instrumento.antigo_dono")
        .optional({ nullable: true })
        .isString()
        .isLength({ max: 150 }),

    // Campos de PARTITURA
    body("partitura.id_musica")
        .if((value, { req }) => req.body.partitura !== undefined)
        .exists({ checkFalsy: true })
        .withMessage("A música é obrigatória")
        .bail()
        .isInt({ min: 1 })
        .withMessage("Informe um ID de música válido")
        .toInt(),

    body("partitura.autor")
        .optional({ nullable: true })
        .isString()
        .isLength({ max: 150 }),

    body("partitura.ano_criacao")
        .optional({ nullable: true })
        .isInt({ min: 0, max: 2147483647 })
        .withMessage("Ano de criação inválido")
        .toInt(),

    body("partitura.arquivo_url")
        .optional({ nullable: true })
        .isString()
        .isLength({ max: 500 }),

    body("ids_colecao")
        .optional()
        .isArray()
        .withMessage("ids_colecao precisa ser uma lista")
        .bail()
        .custom(ids => ids.every(id => Number.isInteger(Number(id)) && Number(id) > 0))
        .withMessage("A lista possui um ID de coleção inválido"),
];


module.exports = {
    validarDocumentoColecao,
    validarInstrumentoColecao,
    validarPartituraColecao,
    validarAcervo,
    validarIdItem,
    validarAtualizacaoAcervo
};
