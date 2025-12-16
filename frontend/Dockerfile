FROM node:20-alpine as build-deps

WORKDIR /usr/src/app
COPY . .

ENV NODE_OPTIONS --openssl-legacy-provider

RUN --mount=type=cache,target=/root/.npm \
    npm ci && npm run build

# https://github.com/ticketz-oss/ticketz-docker-base/pkgs/container/nginx-alpine
# Source verificado em 16/12/2025 por Fabricio Sander
FROM ghcr.io/ticketz-oss/nginx-alpine@sha256:55b9eaf6e9967e9992491f78aa8078233a84ed78063cb5907af3e89ff9e0ac71

WORKDIR /usr/share/nginx/html

COPY --from=build-deps /usr/src/app/build /var/www/public
COPY --from=build-deps /usr/src/app/node_modules/@socket.io/admin-ui/ui/dist /var/www/public/socket-admin
COPY nginx /etc/nginx

CMD (echo "{" && while IFS='=' read -r name value; do \
    printf '\t"%s": "%s"\n' "$name" "$value"; \
    done < <(env) | sed '$!s/$/,/' && echo "}")  > /var/www/public/config.json \
    && if [ -n "$BACKEND_SERVICE" ]; then \
    BACKEND_IP=$(getent hosts $BACKEND_SERVICE | awk '{ print $1 }') \
    && echo "$BACKEND_IP backend" >> /etc/hosts; \
    fi \
    && nginx -g "daemon off;"
