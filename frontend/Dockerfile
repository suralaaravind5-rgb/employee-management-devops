FROM node:22-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:1.28-alpine

# Update Alpine packages and remove pinned Nginx packages
RUN apk update && \
    apk upgrade --no-cache && \
    apk del nginx nginx-module-acme nginx-module-geoip nginx-module-image-filter nginx-module-njs nginx-module-xslt && \
    apk add --no-cache nginx && \
    rm -rf /var/cache/apk/*

COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/templates/default.conf.template

ENV API_GATEWAY_URL=http://api-gateway-service:8090
ENV NGINX_ENVSUBST_FILTER=^API_GATEWAY_URL$

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -q --spider http://127.0.0.1/health || exit 1
