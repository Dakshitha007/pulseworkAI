FROM node:26-alpine AS builder 

WORKDIR /build

COPY package*.json ./

RUN npm install

COPY . .

RUN npm run dev

FROM nginx:alpine

COPY --from=builder /build/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]