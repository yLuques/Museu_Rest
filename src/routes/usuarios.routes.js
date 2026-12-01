const router = require("express").Router();
const controller = require("../controllers/usuarios.controller");
const {
    validarCriacaoUsuario,
    validarAtualizacaoUsuario,
    validarIdUsuario
} = require("../validators/usuarios.validador");
const validarResultado = require("../middleware/validarResultado");
const { autenticarJwt } = require("../middleware/autenticacaoJwt");

// Todas as rotas de gerenciamento de usuários exigem token válido.
router.use(autenticarJwt);
router.get("/", controller.listar);
router.get("/:id_usuario", validarIdUsuario, validarResultado, controller.buscarPorId);
router.post("/", validarCriacaoUsuario, validarResultado, controller.criar);
router.put("/:id_usuario", validarIdUsuario, validarAtualizacaoUsuario, validarResultado, controller.atualizar);
router.delete("/:id_usuario", validarIdUsuario, validarResultado, controller.remover);
module.exports = router;
