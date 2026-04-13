# base-api

`base-api`, Express + TypeScript + Prisma + PostgreSQL tabanlı, JWT ve cookie destekli bir API iskeletidir. Proje; kimlik doğrulama, rol bazlı yetkilendirme, merkezi hata yönetimi, standart response formatı ve e2e test yapısı ile birlikte gelir.

## İçindekiler

- [Proje yapısı](#proje-yapısı)
- [Nasıl çalışır](#nasıl-çalışır)
- [Yetkilendirme ve güvenlik akışı](#yetkilendirme-ve-güvenlik-akışı)
- [API uçları](#api-uçları)
- [Kurulum](#kurulum)
- [Çalıştırma](#çalıştırma)
- [Veritabanı ve Prisma](#veritabanı-ve-prisma)
- [Testler](#testler)
- [Kullanılan paketler](#kullanılan-paketler)
- [Ortam değişkenleri](#ortam-değişkenleri)

## Proje yapısı

Ana klasörler ve sorumlulukları:

```text
src/
  index.ts               # Uygulamayı ayağa kaldıran giriş noktası
  app.ts                 # Express uygulama konfigürasyonu
  routes.ts              # Modül rotalarının birleştiği üst seviye router
  config/env.ts          # Ortam değişkenleri
  middlewares/           # Güvenlik, auth, rate limit, validation, error middleware'leri
  modules/
    main/                # Health / ana endpoint
    auth/                # login, register, refresh, logout
    user/                # kullanıcı işlemleri
  utils/
    prisma.ts            # Prisma client kurulumu
    logger/              # Winston loglama
    response/            # standart response ve error sınıfı
  types/                 # Request ve response tipleri

prisma/
  schema.prisma          # Kullanıcı modeli ve Role enum'u

tests/
  setup.ts               # Test öncesi veritabanı temizliği
  e2e/                   # auth ve user e2e testleri
```

## Nasıl çalışır

İstek akışı özetle şu şekildedir:

1. `src/index.ts` uygulamayı başlatır ve sunucuyu dinlemeye açar.
2. `src/app.ts` üzerinde güvenlik, loglama, cookie, rate limit ve body parser middleware'leri uygulanır.
3. Tüm API endpoint'leri `config.apiPrefix` altında `src/routes.ts` ile birleştirilir.
4. `src/modules/main/main.routes.ts`, `src/modules/auth/auth.routes.ts` ve `src/modules/user/user.routes.ts` bu yapının altına bağlanır.
5. Response'lar `src/utils/response/responder.ts` ile ortak formata dönüştürülür.
6. Hatalar `src/middlewares/error.middleware.ts` içinde merkezileştirilir ve `ApiError` yapısıyla döndürülür.

### Response standardı

Başarılı cevaplar aşağıdaki temel formatı kullanır:

```json
{
  "success": true,
  "requestId": "...",
  "timestamp": "...",
  "version": "v1",
  "data": {}
}
```

Hatalar ise şu yapıyla döner:

```json
{
  "success": false,
  "requestId": "...",
  "timestamp": "...",
  "version": "v1",
  "error": {
	"code": "UNAUTHORIZED",
	"message": "...",
	"details": []
  }
}
```

## Yetkilendirme ve güvenlik akışı

### Genel güvenlik katmanı

`src/app.ts` içinde uygulanan ortak middleware sırası:

1. `requestId` → her isteğe benzersiz bir kimlik verir.
2. `morganMiddleware` → HTTP loglarını üretir.
3. `helmetMiddleware` → güvenlik başlıklarını ekler.
4. `corsMiddleware` → izinli origin'lerden gelen isteklere izin verir.
5. `cookieMiddleware` → cookie okuma/yazma desteği sağlar.
6. `generalLimiter` → tüm API için temel rate limit uygular.
7. `express.json()` / `express.urlencoded()` → body parsing yapar.

### Kimlik doğrulama

- `POST /api/auth/login` sonrası access token response içinde döner.
- Refresh token ayrıca `httpOnly` cookie olarak `jwt` adıyla set edilir.
- Korunan `users` rotaları için `verifyToken` middleware'i kullanılır.
- `verifyToken`, `Authorization: Bearer <token>` başlığını bekler.
- Token doğrulaması başarılı olursa `req.user` içine kullanıcı bilgisi eklenir.

### Rol bazlı yetkilendirme

`requireRole([...])` middleware'i, `req.user.role` değerine göre erişim kontrolü yapar.

- `ADMIN`, `EDITOR` → kullanıcı listesini ve profil bilgisini görebilir.
- `ADMIN` → kullanıcı güncelleme ve silme işlemlerini yapabilir.

### Validation akışı

`validate(schema)` middleware'i, Zod şemaları ile `body`, `query` ve `params` alanlarını doğrular.

- Auth giriş/kayıt için `loginSchema` ve `registerSchema`
- Kullanıcı güncelleme için `userUpdateSchema`

## Akışlar

### Kayıt akışı

`POST /api/auth/register`

1. İstek `registerSchema` ile doğrulanır.
2. `authLimiter` ile rate limit uygulanır.
3. E-posta zaten varsa `CONFLICT` hatası döner.
4. Şifre `argon2` ile hash'lenir.
5. Yeni kullanıcı `role: USER` ile veritabanına kaydedilir.
6. Cevap `201 Created` olarak döner.

### Giriş akışı

`POST /api/auth/login`

1. İstek `loginSchema` ile doğrulanır.
2. `authLimiter` uygulanır.
3. E-posta/şifre doğrulanır.
4. `jsonwebtoken` ile access token ve refresh token üretilir.
5. Refresh token veritabanında saklanır.
6. Refresh token `jwt` cookie'si olarak set edilir.
7. Response içinde accessToken, refreshToken, tokenType ve user bilgisi döner.

### Refresh akışı

`GET /api/auth/refresh`

1. `jwt` cookie'si okunur.
2. Cookie yoksa `UNAUTHORIZED` döner.
3. Refresh token veritabanındaki token ile eşleşir.
4. Token doğrulanır.
5. Yeni access token üretilir ve döner.

### Logout akışı

`POST /api/auth/logout`

1. `jwt` cookie'si okunur.
2. DB'deki refresh token sıfırlanır.
3. Cookie temizlenir.
4. `204 No Content` döner.

### Kullanıcı akışları

`/api/users` altındaki tüm rotalar `verifyToken` ile korunur.

- `GET /api/users` → `ADMIN` ve `EDITOR`
- `GET /api/users/profile` → `ADMIN` ve `EDITOR`
- `PUT /api/users/:id` → `ADMIN`
- `DELETE /api/users/:id` → `ADMIN`

## API uçları

| Method | Endpoint | Açıklama | Yetki |
|---|---|---|---|
| GET | `/api` | API çalışıyor yanıtı | Açık |
| POST | `/api/auth/register` | Yeni kullanıcı kaydı | Açık |
| POST | `/api/auth/login` | Giriş yapma | Açık |
| GET | `/api/auth/refresh` | Refresh token ile yeni access token | Cookie gerekir |
| POST | `/api/auth/logout` | Oturumu sonlandırma | Cookie gerekir |
| GET | `/api/users` | Kullanıcı listesi | Bearer token + ADMIN/EDITOR |
| GET | `/api/users/profile` | Giriş yapan kullanıcının profili | Bearer token + ADMIN/EDITOR |
| PUT | `/api/users/:id` | Kullanıcı güncelleme | Bearer token + ADMIN |
| DELETE | `/api/users/:id` | Kullanıcı silme | Bearer token + ADMIN |

## Kurulum

### Gereksinimler

- Node.js
- PostgreSQL
- `.env` ve test için `.env.test`

### Bağımlılıkları yükleme

```bash
npm install
```

### Ortam dosyalarını hazırlama

`.env` dosyasında en az şu değerler bulunmalıdır:

```env
NODE_ENV=development
PORT=3000
API_VERSION=v1
API_PREFIX=/api
DATABASE_URL=postgresql://...
LOG_LEVEL=info
JWT_ACCESS_SECRET=...
JWT_REFRESH_SECRET=...
ACCESS_TOKEN_EXPIRES_IN=15m
REFRESH_TOKEN_EXPIRES_IN=7d
```

Testler için ayrıca `.env.test` kullanılmaktadır.

## Ortam değişkenleri

| Değişken | Açıklama |
|---|---|
| `NODE_ENV` | Çalışma ortamı (`development`, `production`, `test`) |
| `PORT` | Sunucunun dinleyeceği port |
| `API_VERSION` | Response sürüm bilgisi |
| `API_PREFIX` | API kök prefix'i (`/api`) |
| `DATABASE_URL` | PostgreSQL bağlantı adresi |
| `LOG_LEVEL` | Winston log seviyesi |
| `JWT_ACCESS_SECRET` | Access token imzalama anahtarı |
| `JWT_REFRESH_SECRET` | Refresh token imzalama anahtarı |
| `ACCESS_TOKEN_EXPIRES_IN` | Access token süresi |
| `REFRESH_TOKEN_EXPIRES_IN` | Refresh token süresi |

## Çalıştırma

### Geliştirme modu

```bash
npm run dev
```

### Derleme

```bash
npm run build
```

### Derlenmiş uygulamayı çalıştırma

Bu projede `start` script'i tanımlı değil. Derledikten sonra sunucuyu şu şekilde başlatabilirsin:

```bash
node dist/index.js
```

## Veritabanı ve Prisma

Prisma client `src/utils/prisma.ts` içinde `@prisma/adapter-pg` ile PostgreSQL bağlantısı kullanılarak oluşturulur.

`prisma/schema.prisma` içindeki temel yapı:

- `Role` enum: `ADMIN`, `EDITOR`, `USER`
- `User` modeli: kimlik bilgileri, profil alanları, refresh token, email doğrulama alanları, aktiflik durumu ve zaman damgaları

Test veritabanı senaryosu için mevcut komutlar:

```bash
npm run test:prepare
```

Bu komut `.env.test` üzerinden Prisma ile şemayı veritabanına uygular.

## Testler

Test altyapısı `Vitest` ve `Supertest` üzerine kuruludur.

- `tests/setup.ts` her testten önce kullanıcıları temizler.
- `tests/e2e/auth.test.ts` kayıt, giriş ve hata senaryolarını kontrol eder.
- `tests/e2e/user.test.ts` token ile korunan kullanıcı endpoint'lerini test eder.

### Test çalıştırma

```bash
npm run test
```

### Test akışı notu

Önce test veritabanını hazırlamak için:

```bash
npm run test:prepare
```

Sonra testleri çalıştır:

```bash
npm run test
```

## Kullanılan paketler

### Runtime bağımlılıkları

- `express` → HTTP sunucusu
- `@prisma/client` ve `@prisma/adapter-pg` → ORM ve PostgreSQL adapter'ı
- `argon2` → şifre hashleme
- `jsonwebtoken` → access/refresh token üretimi ve doğrulama
- `cookie-parser` → refresh token cookie okuma
- `cors` → CORS yönetimi
- `helmet` → güvenlik başlıkları
- `express-rate-limit` → istek sınırlama
- `winston` ve `winston-daily-rotate-file` → loglama
- `zod` → request doğrulama
- `uuid` → request ID üretimi
- `dotenv` → environment değişkenleri

### Geliştirme / test bağımlılıkları

- `typescript` → TypeScript derleme
- `tsx` → geliştirme ortamında çalışma
- `vitest` → test koşucu
- `supertest` → HTTP endpoint testi
- `dotenv-cli` → test komutlarında environment yükleme
- `prisma` → schema ve migration/push işlemleri
- `nodemon` → geliştirme sırasında yeniden başlatma desteği

## Loglama

Loglar `logs/` klasörüne günlük olarak yazılır:

- `logs/error-YYYY-MM-DD.log`
- `logs/combined-YYYY-MM-DD.log`

Geliştirme ortamında console log da aktiftir.

## Kısa notlar

- `GET /api/users/profile` endpoint'i `req.user` içindeki token payload'ını kullanır.
- `auth` tarafında refresh token hem DB'de saklanır hem cookie olarak tutulur.
- Hatalar `ApiError` üzerinden standartlaştırılır.
- API response'ları `success / requestId / timestamp / version` alanlarını ortak olarak içerir.



