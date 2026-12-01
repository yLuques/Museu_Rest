const express = require('express')
const midiaController = require('../controllers/midia.controller')
const {validarMidias} = require('../validators/midia.validador')
const validarResultado = require('../middleware/validarResultado')
const {autenticarJwt} = require('../middleware/autenticacaoJwt')


const router = express.Router()

router.use(autenticarJwt)
router.get('/', midiaController.listar)
router.get('/:id_midia',midiaController.buscarPorId)
router.post('/:id_item/', validarMidias, validarResultado, midiaController.criar)
router.put('/:id_midia', validarMidias, validarResultado, midiaController.atualizar)
router.delete('/:id_midia', midiaController.remover)

module.exports = router