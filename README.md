# Kurio — Marketplace de NFTs

Base do desafio em React + TypeScript, com a stack solicitada e a tela inicial alinhada ao frame de referência.

## Começar

```bash
npm install
npm run dev
```

## Stack

React, TypeScript, Vite, TanStack Router, TanStack Query, Axios, Socket.IO Client, Tailwind CSS, MSW, Playwright e utilitários para componentes shadcn/ui.

Tailwind está configurado via plugin do Vite e é usado para posicionamento, espaçamento e estilos responsivos. Os componentes shadcn/ui utilizados ficam em `src/components/ui`; para adicionar outros, use `npx shadcn@latest add <componente>`. Os tokens de tema ficam no início de `src/styles.css`. Os valores atuais foram estimados visualmente a partir do print recebido; não são valores extraídos do arquivo Figma.

O modal de autenticação abre em `/?auth=login` ou `/?auth=register`. Login e cadastro têm interface e validação HTML inicial; ainda precisam ser conectados aos handlers MSW e à sessão simulada.

## Scripts

`npm run dev`, `npm run build`, `npm run preview`, `npm run typecheck`, `npm run lint` e `npm run test:e2e`.
