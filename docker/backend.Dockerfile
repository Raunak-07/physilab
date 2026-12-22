FROM node:22-slim
RUN apt-get update && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY server/package*.json ./
RUN npm install
COPY server .
RUN npx prisma generate
CMD ["node","--import","tsx","src/server.ts"]
