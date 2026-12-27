FROM node:24-alpine AS build
WORKDIR /build
COPY package.json package-lock.json tsconfig.json ./
COPY server/ ./server/
COPY src/ ./src/
RUN --mount=type=cache,target=/root/.npm --mount=type=secret,id=npm_ca \
 if test -f /run/secrets/npm_ca; then export NODE_EXTRA_CA_CERTS=/run/secrets/npm_ca; fi \
 && npm ci --prefer-offline --ignore-scripts --no-audit --no-fund \
 && npm run build:server \
 && npm prune --prefer-offline --omit=dev --ignore-scripts --no-audit --no-fund \
 && mkdir /app && mv node_modules server-dist package.json /app/

FROM node:24-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --chown=node:node --from=build /app/ ./
USER node
EXPOSE 2567
HEALTHCHECK --interval=30s --timeout=6s --start-period=30s --retries=3 CMD ["node","-e","fetch('http://127.0.0.1:'+(process.env.PORT||2567)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node","server-dist/index.mjs"]
