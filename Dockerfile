# --- AŞAMA 1: BUILDER (Derleme Aşaması) ---
FROM node:20-alpine AS builder

# Prisma'nın çalışması için gerekli kütüphaneler
RUN apk add --no-cache openssl

WORKDIR /app

# Sadece paket tanımlarını kopyala ve indir (Önbellekleme performansı için)
COPY package*.json ./
COPY prisma ./prisma/
RUN npm install --legacy-peer-deps

# Tüm kodu kopyala
COPY . .

# Prisma istemcisini oluştur ve TypeScript kodunu derle
RUN npx prisma generate
RUN npm run build

# --- AŞAMA 2: PRODUCTION (Canlı Ortam Aşaması) ---
FROM node:20-alpine AS runner

RUN apk add --no-cache openssl

WORKDIR /app

# Canlı ortam değişkenini ayarla
ENV NODE_ENV=production

# Sadece çalışan bağımlılıkları yükle (dev dependencies olmadan)
COPY package*.json ./
RUN npm install --omit=dev --legacy-peer-deps

# Derlenmiş kodları ve Prisma şemasını Builder'dan al
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/prisma.config.ts ./prisma.config.ts
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma

# Uygulama portunu dışarı aç
EXPOSE 3000

# Konteyner başlarken veritabanını güncelle ve uygulamayı başlat
# (package.json içinde start:prod komutu tanımlayacağız)
CMD ["npm", "run", "start:prod"]