const express = require("express");
const controller = require("../controllers/colecao.controller");
const { validarColecao, validarIdColecao } = require("../validators/colecao.validador");
const validarResultado = require("../middleware/validarResultado");
const { autenticarJwt } = require("../middleware/autenticacaoJwt");

const router = express.Router();
router.use(autenticarJwt);
router.get("/", controller.listar);
router.get("/:id_colecao/itens", validarIdColecao, controller.listarItens);
router.get("/:id_colecao", validarIdColecao, controller.buscarPorId);
router.post("/", validarColecao, validarResultado, controller.criar);
router.put("/:id_colecao", validarIdColecao, validarColecao, validarResultado, controller.atualizar);
router.delete("/:id_colecao", validarIdColecao, controller.remover);
module.exports = router;
