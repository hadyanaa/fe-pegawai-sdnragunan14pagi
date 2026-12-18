# STAGE 1: Build Frontend
FROM node:20-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm ci || npm install

COPY . .
ARG VITE_API_BASE_URL=https://api.sdnragunan14pagi.sch.id/api
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

RUN npm run build

# STAGE 2: Serve dengan Nginx Alpine
FROM nginx:alpine
RUN rm -rf /usr/share/nginx/html/*
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
