# Compras & Suprimentos / React

[Read in English](./README.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE) ![Free](https://img.shields.io/badge/price-free-brightgreen)

Sistema de compras corporativas em React 19 + Tailwind: portal público do fornecedor com oportunidades abertas, envio de proposta e cadastro em três etapas; departamento de compras com requisição aprovada por alçada, rodada de cotação, mapa comparativo item × fornecedor destacando o menor preço e calculando a economia, escolha do vencedor com justificativa obrigatória quando não é o mais barato, pedidos com recebimento parcial, e fornecedores com nota média das entregas. O orçamento do centro de custo mostra o comprometido e alerta ao estourar. i18n pt-BR/en/es, PWA, dark mode.

## Destaques

- Mapa comparativo com menor preço por item
- Aprovação por alçada e centro de custo
- Recebimento parcial e pedido atrasado
- Fornecedor com nota média das entregas
- i18n pt-BR/en/es, PWA, dark mode

## Telas em destaque

- Mapa comparativo: Item × fornecedor
- Requisição: Itens e alçada
- Pedidos: Recebimento e atraso
- Fornecedores: Homologação e nota

## Stack

- React 19
- TypeScript
- Vite 6
- Tailwind CSS v4
- Zustand
- React Router 7
- ApexCharts
- Formik

## Requisitos

- Node.js 20 ou mais novo, com npm

## Como rodar

```bash
npm install
npm run dev
```

O servidor de desenvolvimento mostra a URL local para abrir.

Conta de demonstração:

- `compras@suprir.com` / `demo123`

## Build de produção

```bash
npm run build
```

Gera o pacote de produção em `dist/`; para conferir localmente, `npm run preview`. Qualquer hospedagem estática serve; para as rotas no cliente, redirecione caminhos desconhecidos para `index.html`.

## Estrutura do projeto

```
src/
├── assets/  styles
├── components/  app, layout, pr, ui
├── data/
├── hooks/
├── i18n/  locales
├── lib/
├── pages/  app, public
├── stores/
```

## Outras tecnologias

Este template também existe em outras 4 tecnologias, com as mesmas telas e a mesma identidade visual. Todas são gratuitas:

- Vue 3: https://github.com/danilo62x/procurement-vue3
- Angular 19: https://github.com/danilo62x/procurement-angular
- Laravel 11: https://github.com/danilo62x/procurement-laravel
- HTML estático: https://github.com/danilo62x/procurement-html

Mais templates gratuitos (painéis admin, sistemas por segmento e apps Flutter): https://github.com/danilo62x?tab=repositories

## Licença

[MIT](./LICENSE), copyright 2026 Danilo Quinelato.
