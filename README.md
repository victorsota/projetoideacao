# Mercadinho Maria

Aplicativo simples de gestão de estoque para um mercadinho, pensado para uso fácil por pessoas idosas.

## Funções

- Cadastro de produtos
- Edição de preços
- Controle de quantidade em estoque
- Alerta de estoque baixo
- Organização por categoria e prateleira
- Salvamento local com SQLite
- Alternância de tema: roxo/preto e modo branco/roxo

## Versão desktop

Foi adicionada uma versão desktop em [desktop](desktop) com Electron + SQLite local, mantendo o mesmo fluxo do aplicativo:

- Cadastro/edição de produto
- Edição de preços
- Ajuste rápido de estoque (+1 e -1)
- Filtro de estoque baixo
- Tema roxo/preto e branco/roxo

Para rodar a versão desktop:

1. `cd desktop`
2. `npm install`
3. `npm start`

Ou pela raiz do projeto:

1. `npm run desktop`

## Rodando no Expo Go

1. Instale as dependências com `npm install`
2. Rode `npm start`
3. Escaneie o QR Code com o Expo Go no celular

## Tecnologias

- Expo
- React Native
- SQLite local
