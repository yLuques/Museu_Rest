const express = require("express");

const acervoController = require("../controllers/acervo.controller");

const {
  validarAcervo,
  validarDocumentoColecao,
  validarInstrumentoColecao,
  validarPartituraColecao,
  validarIdItem,
  validarAtualizacaoAcervo,
} = require("../validators/acervo.validador");

const { validarIdColecao } = require("../validators/colecao.validador");

const validarResultado = require("../middleware/validarResultado");

const { autenticarJwt } = require("../middleware/autenticacaoJwt");

const router = express.Router();

router.use(autenticarJwt);

router.get("/", acervoController.listar);

// Rotas específicas antes de /:id_item para não serem interpretadas como IDs.
router.get("/recentes", acervoController.listarRecentes);
router.get("/pagina", acervoController.listarPagina);
router.get("/buscar", acervoController.buscar);

router.get(
  "/:id_item",
  validarIdItem,
  validarResultado,
  acervoController.buscarPorId,
);

router.post("/", validarAcervo, validarResultado, acervoController.criar);

router.post(
  "/documento/:id_colecao",
  validarIdColecao,
  validarDocumentoColecao,
  validarResultado,
  acervoController.criarDocumentoNaColecao,
);

router.post(
  "/instrumento/:id_colecao",
  validarIdColecao,
  validarInstrumentoColecao,
  validarResultado,
  acervoController.criarInstrumentoNaColecao,
);

router.post(
  "/partitura/:id_colecao",
  validarIdColecao,
  validarPartituraColecao,
  validarResultado,
  acervoController.criarPartituraNaColecao,
);

// Aliases explícitos para atualização das especializações.
// O endpoint genérico continua disponível para compatibilidade.
router.put(
  "/documento/:id_item",
  validarIdItem,
  validarAtualizacaoAcervo,
  validarResultado,
  acervoController.atualizar,
);

router.put(
  "/instrumento/:id_item",
  validarIdItem,
  validarAtualizacaoAcervo,
  validarResultado,
  acervoController.atualizar,
);

router.put(
  "/partitura/:id_item",
  validarIdItem,
  validarAtualizacaoAcervo,
  validarResultado,
  acervoController.atualizar,
);

router.put(
  "/:id_item",
  validarIdItem,
  validarAtualizacaoAcervo,
  validarResultado,
  acervoController.atualizar,
);

router.delete(
  "/:id_item",
  validarIdItem,
  validarResultado,
  acervoController.remover,
);

module.exports = router;
