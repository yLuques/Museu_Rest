const express = require('express')
const musicaController = require('../controllers/musica.controller')
const {validarMusicas} = require('../validators/musica.validador')
const validarResultado = require('../middleware/validarResultado')
const {autenticarJwt} = require('../middleware/autenticacaoJwt')


const router = express.Router()

router.use(autenticarJwt)
router.get('/', musicaController.listar)
router.get('/:id_musica',musicaController.buscarPorId)
router.post('/', validarMusicas, validarResultado, musicaController.criar)
router.put('/:id_musica', validarMusicas,validarResultado, musicaController.atualizar)
router.delete('/:id_musica', musicaController.remover)

module.exports = router