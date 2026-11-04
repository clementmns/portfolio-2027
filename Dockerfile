# NOTE: same Node and pnpm versions as CI.
FROM node:24-slim AS build
RUN npm install -g pnpm@11.17.0
WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build

# NOTE: static-web-server answers with 404.html on its own.
FROM joseluisq/static-web-server:2.44
# NOTE: its default cache rules keep .pdf and .png for a year, which would hide a new resume behind the same URL.
ENV SERVER_PORT=80 \
    SERVER_ROOT=/public \
    SERVER_CACHE_CONTROL_HEADERS=false
EXPOSE 80
COPY --from=build /app/dist /public
