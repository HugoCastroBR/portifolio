# Portfólio

Aplicação de portfólio com frontend Next.js (`web/`) e API NestJS (`api/`).
Os dados são armazenados em PostgreSQL via Prisma.

## Publicação

O deploy usa Vercel para o frontend e Railway para a API e o PostgreSQL.

### API e banco no Railway

1. Crie um projeto no Railway a partir deste repositório e configure o diretório
   raiz do serviço como `api`.
2. Adicione um serviço PostgreSQL ao projeto.
3. Configure estas variáveis no serviço da API:
   - `DATABASE_URL`: referência à URL do serviço PostgreSQL, por exemplo
     `${{Postgres.DATABASE_URL}}` (ajuste `Postgres` se o serviço tiver outro nome).
   - `JWT_SECRET`: um segredo aleatório e exclusivo para produção.
   - `WEB_ORIGINS`: origem do frontend, por exemplo
     `https://seu-site.vercel.app`. Mais de uma origem pode ser separada por
     vírgulas.
   - `NODE_ENV`: `production`.
4. Use `npm run build` como comando de build e `npm run start:prod` como comando
   de inicialização. O Railway fornece `PORT` automaticamente.
5. Depois que o banco estiver disponível, abra o terminal do serviço da API e
   execute `npx prisma db push` para criar as tabelas.
6. Gere um domínio público para o serviço da API. A rota `GET /public` pode ser
   usada para verificar se a API está respondendo.

### Frontend no Vercel

1. Importe este repositório no Vercel e configure `web` como diretório raiz.
2. Defina `NEXT_PUBLIC_API_URL` como o domínio público da API, sem barra final.
3. Faça o deploy e copie o domínio atribuído ao site.
4. Atualize `WEB_ORIGINS` no Railway com o domínio do site e redeploye a API.

Não publique valores reais de `JWT_SECRET` ou credenciais do banco no
repositório. Configure-os somente nas variáveis de ambiente dos provedores.

## Desenvolvimento local

- API: `cd api` e `npm run start:dev`
- Web: `cd web` e `npm run dev`

O frontend usa `NEXT_PUBLIC_API_URL` (padrão `http://localhost:3001`). A API usa
`DATABASE_URL`, `JWT_SECRET` e `WEB_ORIGINS` (padrão CORS
`http://localhost:3000`).
