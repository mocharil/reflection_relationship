# Tidak ada paket yang dipasang; aplikasinya hanya memakai bawaan Node.js.
FROM node:24-alpine

ENV NODE_ENV=production PORT=2026 FOLDER_DATA=/data
WORKDIR /app
COPY package.json server.js index.html ./
COPY src ./src
COPY server ./server
COPY public ./public

# Berjalan sebagai pengguna biasa, jadi folder data harus miliknya.
RUN mkdir -p /data/foto && chown -R node:node /data
USER node
VOLUME /data
EXPOSE 2026

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s CMD wget -q -O /dev/null http://127.0.0.1:2026/
CMD ["node", "server.js"]
