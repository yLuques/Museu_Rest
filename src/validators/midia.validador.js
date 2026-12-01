const { body, param} = require('express-validator')
const { isLength } = require('validator')

const validarMidias = [

body("tipo_midia")
.exists({checkFalsy:true})
.withMessage("É obrigatorio, colocar o tipo do arquivo")
.isLength({min:1, max:30})
.withMessage("Campo ultrapassou o limite de caracteres (Min: 1 , Max: 30"),

body("arquivo_url")
.exists({checkFalsy:true})
.withMessage("o Url do arquivo é obrigatorio")
.isLength({min:1 , max:500})
.withMessage("Até 500 caracteres a url do arquivo")


]

module.exports = {validarMidias}