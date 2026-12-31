# Capturar Solutions — Plataforma de Cardápio Inteligente & Operação

Plataforma multi-restaurante construída pela **Capturar Solutions** com projeto piloto **Bertola Parrilla** (`/bertola`) e ambiente demonstrativo comercial (`/demo`).

## Rotas principais

| Rota | Acesso | Descrição |
| --- | --- | --- |
| `/` | Público | Home institucional clean e humanizada da Capturar Solutions |
| `/bertola` (ou `/bertola?mesa=05`) | Público (mesa) | Cardápio editorial fiel ao Brand Book do Bertola Parrilla, busca, sugestões, alternância de fotos nos adicionais, PIX QR Code/Copia e Cola e pagamento no caixa |
| `/demo` | Público | Restaurante fictício para demonstrações comerciais presenciais em tablets |
| `/bertola/cozinha` | Equipe (Cozinha/Caixa/Admin) | KDS ao vivo (`Novo` → `Em preparo` → `Pronto`), impressão de comanda térmica 80mm e bloqueio rápido de disponibilidade |
| `/bertola/admin` | Admin Restaurante / Master | Dashboard de indicadores (faturamento, pratos vendidos, item mais vendido, ticket médio, pedidos por horário), CRUD de pratos com compressão WebP, cupons, equipe, PIX e links de QR Code |
| `/master` | Master Capturar | Gestão de clientes, criação de novas rotas `/slug` e suspensão centralizada (inadimplência / encerramento) |
| `/login` | Equipe | Autenticação individual |

## Credenciais de teste local (Seed)

- **Master Capturar**: `master@capturarsolutions.com` / `capturar2026`
- **Admin Bertola**: `admin@bertolaparrilla.com` / `bertola2026`
- **Cozinha/Caixa Bertola**: `cozinha@bertolaparrilla.com` / `cozinha2026`

## Como rodar localmente

```bash
npm install
npx prisma db push
npm run db:seed
npm run dev
```

Acesse `http://localhost:3000`.

> Caso queira resetar os dados de teste locais a qualquer momento:
> ```bash
> npm run db:reset
> ```

## Deploy na Hostinger (App Web Node.js + MySQL)

O schema foi modelado pensando desde o início no **MySQL da Hostinger**. Quando for publicar em produção:

1. No painel da Hostinger, crie um banco **MySQL** e anote usuário, senha, host e nome do banco.
2. Substitua `prisma/schema.prisma` pelo conteúdo pronto de `prisma/schema.mysql.prisma` (que altera `provider = "mysql"` e aplica `@db.Text` nos campos longos).
3. Configure as variáveis de ambiente na Hostinger (veja `.env.example`):
   ```env
   DATABASE_URL="mysql://USUARIO:SENHA@HOST:3306/NOME_DO_BANCO"
   AUTH_SECRET="uma-chave-secreta-aleatoria-bem-longa"
   NEXT_PUBLIC_APP_URL="https://seudominio.com.br"
   ```
4. No processo de build/deploy da aplicação Node.js:
   ```bash
   npm install
   npx prisma generate
   npx prisma db push
   npm run build
   npm run start
   ```
5. Para popular o primeiro usuário Master e o Bertola em produção (apenas uma vez):
   ```bash
   npm run db:seed
   ```
   *(Depois altere as senhas padrão e cadastre os acessos individuais de cada funcionário no painel Admin.)*
