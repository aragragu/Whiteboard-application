FROM node:20-slim

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    make \
    g++ \
  && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
COPY tsconfig.json ./
COPY src ./src

RUN npm ci

RUN npm run build

RUN mkdir -p data uploads \
  && chown -R node:node /app

USER node

EXPOSE 3001

CMD ["npm", "run", "start"]
