const express = require("express");
const controller = require("../controllers/colecao.controller");
const { autenticarJwt } = require("../middleware/autenticacaoJwt");

const router = express.Router();
router.use(autenticarJwt);
router.get("/", controller.listaritem);
router.get("/:id_item", controller.buscarIdC);
router.delete("/:id_colecao/:id_item", controller.removerAssociacao);
module.exports = router;
