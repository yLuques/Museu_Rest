require('dotenv').config()
const express = require('express')
const path = require('path')
const acervosRoutes = require('./routes/acervo.routes')
const usuariosRoutes = require('./routes/usuarios.routes')
const categoriasRoutes = require('./routes/categoria.routes')
const colecaoRoutes = require('./routes/colecao.routes')
const midiaRoutes = require('./routes/midia.routes')
const colecaoitemRoutes = require('./routes/colecaoItem.routes')
const musicaRoutes = require('./routes/musica.routes')

const authRoutes = require('./routes/auth.routes')

const app = express()
app.use(express.json())
app.use(express.static(path.join(__dirname, '..', 'public')))


app.get('/api', (req,res)=> {
    res.json({
        mensagem: 'API REST Fatec',
        versao: '1.0.0'
    })
})

app.use('/api/museu/acervo', acervosRoutes)
app.use('/api/museu/categoria', categoriasRoutes)
app.use('/api/museu/usuarios', usuariosRoutes  )
app.use('/api/museu/colecao', colecaoRoutes  )
app.use('/api/museu/colecaoitem', colecaoitemRoutes  )
app.use('/api/museu/midia', midiaRoutes  )
app.use('/api/museu/musica', musicaRoutes  )

app.use('/api/auth',authRoutes)

app.use((erro, req, res, next) => {
    console.error("Erro na API:", erro.message);
    if (res.headersSent) return next(erro);
    if (erro.statusCode) {
        return res.status(erro.statusCode).json({
            erro: erro.message,
            detalhes: erro.detalhes || undefined
        });
    }
    if (erro.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ erro: 'Já existe um registro com esses dados.' });
    }
    if (erro.code === 'ER_NO_REFERENCED_ROW_2') {
        return res.status(400).json({ erro: 'Um dos registros relacionados não existe.' });
    }
    if (erro.code === 'ER_ROW_IS_REFERENCED_2') {
        return res.status(409).json({ erro: 'Não é possível excluir este registro porque existem dados vinculados.' });
    }
    return res.status(500).json({ erro: 'Erro interno do servidor', detalhe: process.env.NODE_ENV === 'development' ? erro.message : undefined });
});

app.use((req, res)=> {
    res.status(404).json({
        erro: 'Rota não encontrada'
    })
})

module.exports = app

