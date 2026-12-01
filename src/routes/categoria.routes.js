const express = require("express");
const controller = require("../controllers/categoria.controller");
const { validarCategorias, validarIdCategoria } = require("../validators/categoria.validador");
const validarResultado = require("../middleware/validarResultado");
const { autenticarJwt } = require("../middleware/autenticacaoJwt");

const router = express.Router();
router.use(autenticarJwt);
router.get("/", controller.listar);
router.get("/:id_categoria/itens", validarIdCategoria, validarResultado, controller.listarItens);
router.get("/:id_categoria", validarIdCategoria, validarResultado, controller.buscarPorId);
router.post("/", validarCategorias, validarResultado, controller.criar);
router.put("/:id_categoria", validarIdCategoria, validarCategorias, validarResultado, controller.atualizar);
router.delete("/:id_categoria", validarIdCategoria, validarResultado, controller.remover);
module.exports = router;
