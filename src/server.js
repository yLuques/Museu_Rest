const app = require('./app')
const port = Number(process.env.PORT) || 3001
const {testarConexa} = require('./config/database')

async function iniciarServidor() {
    try {
        await testarConexa()
        app.listen(port, () => {
            console.log('Servidor rodando')
        })
    } catch(error){
        process.exitCode = 1
    }
}


iniciarServidor()