# Portfólio

Aplicação de portfólio com frontend Next.js (`web/`) e API NestJS (`api/`).
Os dados são armazenados em PostgreSQL via Prisma.

## API pública

- `GET /public`: retorna o nome do proprietário e todos os itens publicados.
- `GET /public/:category`: retorna itens publicados de `experience`, `project`
  ou `course`.
- A rota por categoria aceita `orderby` (também `orderBy`) com `title`, `org`,
  `startDate`, `endDate` ou `createdAt`, e `order` com `asc` ou `desc`.
- A ordenação padrão é `startDate` descendente, com `createdAt` como desempate.

Exemplo: `GET /public/project?orderby=title&order=asc`.

## Blog e imagens

- `GET /blog` e `GET /blog/:slug` listam publicações públicas, com curtidas,
  comentários e tempo estimado de leitura.
- `POST /blog/:slug/comments` e `PUT`/`DELETE /blog/:slug/like` exigem uma conta
  autenticada.
- `GET`, `POST`, `PUT /:id` e `DELETE /:id` em `/admin/blog` são reservados a
  ADMIN e EDITOR.
- `PATCH /users/:id` permite que somente ADMIN edite nome, e-mail, cargo e,
  opcionalmente, senha. O administrador não pode alterar o próprio cargo.
- Imagens de projetos e do blog são enviadas diretamente ao Cloudinary; a API
  assina os uploads sem expor o segredo.

## Publicação

O deploy usa Vercel para o frontend, Render para a API e Neon para o PostgreSQL.

### API e banco

1. Configure o serviço da API com o diretório raiz `api`.
2. Crie um banco PostgreSQL no Neon e configure a variável `DATABASE_URL` no
   Render.
3. Configure `JWT_SECRET`, `WEB_ORIGINS` (domínio do frontend) e
   `NODE_ENV=production` no serviço da API.
4. Configure `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` e
   `CLOUDINARY_API_SECRET` no serviço da API para habilitar uploads de imagens.
   O Cloudinary oferece um plano gratuito com limites de uso; não é necessário
   habilitar cobrança para usar os recursos dentro desses limites.
5. Configure este comando de build:

   ```sh
   npm ci --include=dev && npx prisma generate && npx prisma db push && npm run build
   ```

   Use `npm run start:prod` para iniciar a API; o Render fornece `PORT`.
6. A rota `GET /public` pode ser usada para verificar se a API está respondendo.

### Frontend no Vercel

1. Importe este repositório e configure `web` como diretório raiz.
2. Defina `NEXT_PUBLIC_API_URL` como o domínio público da API, sem barra final.
3. Após o deploy, configure `WEB_ORIGINS` no Render com o domínio atribuído ao
   frontend e redeploye a API.

Não publique valores reais de `JWT_SECRET` ou credenciais do banco no
repositório. Configure-os somente nas variáveis de ambiente dos provedores.
Mantenha também `CLOUDINARY_API_SECRET` somente nas variáveis de ambiente da
API.

## Desenvolvimento local

- API: `cd api` e `npm run start:dev`
- Web: `cd web` e `npm run dev`

O frontend usa `NEXT_PUBLIC_API_URL` (padrão `http://localhost:3001`). A API usa
`DATABASE_URL`, `JWT_SECRET` e `WEB_ORIGINS` (padrão CORS
`http://localhost:3000`).
