FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

ENV NODE_ENV=production
ENV PORT=6061
ENV HOSTNAME="0.0.0.0"

RUN npm run build

EXPOSE 6061

CMD ["npm", "run", "start"]
