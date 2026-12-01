
## Estrutura

```text
acervo_nacional_integrado/
├── index.html                     # entrada: redireciona para login
├── pages/
│   ├── acesso/
│   │   └── login.html             # acesso institucional
│   ├── acervo/
│   │   ├── index.html             # início e busca
│   │   ├── cadastro-peca.html     # cadastro de peça do acervo
│   │   ├── colecoes.html
│   │   ├── categorias.html
│   │   └── item.html              # detalhe de item
│   └── usuarios/
│       └── cadastro.html          # cadastro interno de colaborador
├── assets/
│   ├── css/                       # base + CSS individual de cada tela
│   └── js/                        # interações visuais locais
└── README.md
```

## Caminhos das páginas

| Caminho no projeto | Página |
|---|---|
| `/` ou `/index.html` | Entrada que redireciona para o login |
| `/pages/acesso/login.html` | Login |
| `/pages/acervo/index.html` | Início / Busca |
| `/pages/acervo/cadastro-peca.html` | Novo cadastro de peça |
| `/pages/acervo/colecoes.html` | Coleções |
| `/pages/acervo/categorias.html` | Categorias |
| `/pages/acervo/item.html` | Item catalogado |
| `/pages/usuarios/cadastro.html` | Gestão interna de usuários |

## Fluxo visual

1. Abrir `index.html` (ou `pages/acesso/login.html`).
2. O botão **Entrar no Acervo** encaminha para a página Início / Busca, apenas para demonstrar a navegação.
3. Dentro do sistema, o menu **Usuários** abre o cadastro de colaborador.
4. O botão **Cancelar** retorna ao Início / Busca.
5. O link **Sair** nas páginas internas retorna à tela de login.

