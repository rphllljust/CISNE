FROM node:22-alpine AS base
WORKDIR /app
COPY package*.json ./

FROM base AS deps
RUN npm ci

FROM deps AS builder
COPY tsconfig*.json nest-cli.json ./
COPY src ./src
COPY prisma ./prisma
COPY test ./test
RUN npx prisma generate
RUN npm run build
RUN npm prune --omit=dev

FROM deps AS tester
COPY tsconfig*.json nest-cli.json ./
COPY src ./src
COPY prisma ./prisma
COPY test ./test
RUN npx prisma generate
CMD ["npm", "run", "test:e2e:phase1-smoke"]

FROM deps AS migrator
COPY prisma ./prisma
COPY scripts/deploy/prisma-migrate-safe.sh ./scripts/deploy/prisma-migrate-safe.sh
RUN chmod +x ./scripts/deploy/prisma-migrate-safe.sh
RUN npx prisma generate
CMD ["sh", "./scripts/deploy/prisma-migrate-safe.sh"]

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN mkdir -p /data/uploads
COPY --chown=root:root start.sh ./start.sh
RUN chmod +x ./start.sh
USER node
COPY --chown=node:node --from=builder /app/package*.json ./
COPY --chown=node:node --from=builder /app/node_modules ./node_modules
COPY --chown=node:node --from=builder /app/dist ./dist
COPY --chown=node:node --from=builder /app/prisma ./prisma
EXPOSE 3000
CMD ["sh", "start.sh"]
