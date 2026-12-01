const router = require("express").Router();
const { login, me } = require("../controllers/auth.controller");
const { validarLogin } = require("../validators/usuarios.validador");
const validarResultado = require("../middleware/validarResultado");
const { autenticarJwt } = require("../middleware/autenticacaoJwt");

router.post("/login", validarLogin, validarResultado, login);
router.get("/me", autenticarJwt, me);
module.exports = router;
