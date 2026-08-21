# ==========================================
# Estágio 1: Dependências e Build
# ==========================================
FROM node:20-alpine AS builder

WORKDIR /app

# Instala ferramentas necessárias para compilação se necessário
RUN apk add --no-cache libc6-compat

# Copia manifestos de pacotes
COPY package*.json ./

# Instala todas as dependências (incluindo devDependencies para build)
RUN npm ci

# Copia código-fonte e configurações
COPY tsconfig.json ./
COPY src ./src

# Compila o projeto TypeScript em ESM bundle via tsup
RUN npm run build

# ==========================================
# Estágio 2: Imagem Final de Execução (Runner)
# ==========================================
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3333
ENV HOST=0.0.0.0

# Copia manifestos de pacotes
COPY package*.json ./

# Instala apenas dependências de produção
RUN npm ci --only=production && npm cache clean --force

# Copia o bundle gerado no estágio de build
COPY --from=builder /app/dist ./dist

# Usuário não-root por segurança
USER node

EXPOSE 3333

# Checagem de integridade (Healthcheck)
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://127.0.0.1:3333/api/health || exit 1

CMD ["node", "dist/server.js"]
