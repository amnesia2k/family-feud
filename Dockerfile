# Single-service image: Next.js pages + JSON API + Socket.IO + SQLite.
FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json bun.lock ./
RUN npm install -g bun@1.3.12 && bun install --frozen-lockfile
COPY . .
# Public address baked into canonical links, the sitemap and share images.
ARG SITE_URL=""
ENV SITE_URL=$SITE_URL
RUN bun run build

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production DATA_DIR=/data PORT=3000 HOST=0.0.0.0
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/.next ./.next
COPY --from=build /app/public ./public
COPY --from=build /app/package.json /app/next.config.ts /app/tsconfig.json ./
COPY --from=build /app/server ./server
COPY --from=build /app/src/shared ./src/shared
VOLUME ["/data"]
EXPOSE 3000
# Uses $PORT so the check still works when compose changes the port.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "--disable-warning=ExperimentalWarning", "server/index.ts", "--production"]
