# base-api

`base-api`, Express 5, TypeScript, Prisma ve PostgreSQL ile yazılmış bir REST API iskeletidir. Kimlik doğrulama, rol bazlı yetkilendirme, e-posta doğrulama, şifre sıfırlama, Redis önbelleği, e-posta kuyruğu, Swagger dokümantasyonu, e2e testler ve CI/CD akışı hazır gelir.

Projenin ne yaptığını ve teknolojilerin neden seçildiğini anlatan genel tanıtım için `PROJE_TANITIMI.md` dosyasına bakabilirsin. Bu dosya geliştirici içindir: kurulum, komutlar ve çalışma şekli.

## İçindekiler

- [Hızlı başlangıç](#hızlı-başlangıç)
- [Komutlar](#komutlar)
- [Ortam değişkenleri](#ortam-değişkenleri)
- [Proje yapısı](#proje-yapısı)
- [İstek akışı](#istek-akışı)
- [API uçları](#api-uçları)
- [Kimlik doğrulama akışları](#kimlik-doğrulama-akışları)
- [Sağlık kontrolü](#sağlık-kontrolü)
- [Veritabanı ve Prisma](#veritabanı-ve-prisma)
- [Testler](#testler)
- [CI/CD](#cicd)
- [Loglama](#loglama)

## Hızlı başlangıç

### Docker ile

API, PostgreSQL ve Redis tek komutla başlar. Compose, JWT secret'larını `docker-compose.yml` ile aynı klasördeki `.env` dosyasından okur ve tanımlı değillerse başlamayı reddeder:

```bash
cp .env.example .env     # JWT_ACCESS_SECRET ve JWT_REFRESH_SECRET değerlerini doldurun
docker compose up --build
```

Secret üretmek için:

```bash
openssl rand -hex 32
```

Açılışta `prisma migrate deploy` çalışır ve tablolar oluşur. API `http://localhost:3000/api` adresinde yanıt verir.

### Yerel geliştirme

Node.js 20, çalışan bir PostgreSQL ve Redis gerekir.

```bash
npm install --legacy-peer-deps
cp .env.example .env     # DATABASE_URL, Redis ve JWT değerlerini doldurun
npx prisma generate
npx prisma migrate deploy
npm run dev
```

`--legacy-peer-deps` bayrağı, `npm install` komutunun vitest'in peer bağımlılık çözümünde hata vermesi durumunda gerekir.

## Komutlar

| Komut | Açıklama |
|---|---|
| `npm run dev` | `tsx watch` ile canlı yenilemeli geliştirme sunucusu |
| `npm run build` | `tsc` ile derler, `tsc-alias` ile `@/` yollarını çözer (`dist/`) |
| `npm start` | Derlenmiş uygulamayı çalıştırır (`dist/index.js`) |
| `npm run start:prod` | Migration'ları uygular, sonra uygulamayı başlatır. Docker bu komutu kullanır |
| `npm run typecheck` | Derleme çıktısı üretmeden tip kontrolü yapar |
| `npm run test:prepare` | `.env.test` ile test veritabanına şemayı uygular |
| `npm test` | Testleri izleme modunda çalıştırır (`.env.test` kullanır) |
| `npm run test:ci` | Testleri bir kez çalıştırıp çıkar. Ortam değişkenleri dışarıdan verilir |

## Ortam değişkenleri

Örnek değerler `.env.example` dosyasındadır. Testler için ayrıca `.env.test` kullanılır. İki dosya da git'e eklenmez.

| Değişken | Açıklama | Varsayılan |
|---|---|---|
| `NODE_ENV` | `development`, `production` veya `test` | `development` |
| `PORT` | Sunucu portu | `3000` |
| `API_VERSION` | Yanıtlardaki sürüm bilgisi | `v1` |
| `API_PREFIX` | API kök yolu | `/api` |
| `DATABASE_URL` | PostgreSQL bağlantı adresi | zorunlu |
| `LOG_LEVEL` | Winston log seviyesi | `info` |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | Token imzalama anahtarları. Production'da en az 32 karakter ve birbirinden farklı olmalı | zorunlu |
| `ACCESS_TOKEN_EXPIRES_IN` | Access token süresi | `15m` |
| `REFRESH_TOKEN_EXPIRES_IN` | Refresh token süresi | `7d` |
| `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASS` | Redis bağlantısı | zorunlu (şifre isteğe bağlı) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` | E-posta gönderimi | boş |
| `FRONTEND_URL` | E-postalardaki bağlantıların kök adresi | boş |
| `CORS_ORIGINS` | İzinli origin'ler, virgülle ayrılır | `http://localhost:3000` |
| `REQUIRE_EMAIL_VERIFICATION` | `true` ise e-postasını doğrulamayan kullanıcı giriş yapamaz | `false` |
| `EMAIL_RETRY_ATTEMPTS` | Başarısız e-posta görevinin en fazla deneme sayısı | `5` |
| `EMAIL_RETRY_DELAY_MS` | İlk yeniden deneme beklemesi (her denemede ikiye katlanır) | `5000` |
| `EMAIL_ENQUEUE_TIMEOUT_MS` | E-postayı kuyruğa eklemek için en fazla bekleme süresi | `2000` |
| `ENABLE_SWAGGER` | `/api-docs` adresini açar | production'da `false`, diğerlerinde `true` |
| `PUBLIC_URL` | Swagger'da görünen sunucu adresi | `http://localhost:<PORT>` |

Production'da `DATABASE_URL`, Redis ve JWT değişkenleri eksikse ya da secret'lar kısa veya aynıysa uygulama açılmaz.

## Proje yapısı

Her özellik `modules/` altında kendi klasöründe yer alır ve `routes`, `controller`, `service`, `schemas` dosyalarından oluşur.

```text
src/
  index.ts                 # Sunucu girişi, graceful shutdown
  app.ts                   # Middleware zinciri ve uygulama kurulumu
  routes.ts                # Modül rotalarının birleştiği yer
  config/                  # env, redis, swagger
  middlewares/             # auth, role, validate, cache, rateLimit, cors, error vb.
  modules/
    main/                  # API kök ucu ve sağlık kontrolü
    auth/                  # kayıt, giriş, refresh, çıkış, e-posta doğrulama, şifre sıfırlama
    user/                  # kullanıcı listeleme, güncelleme, silme
  utils/
    prisma.ts              # Prisma client (PostgreSQL adapter)
    withTimeout.ts         # Takılan işlemleri zaman aşımıyla keser
    queues/                # BullMQ e-posta kuyruğu ve worker
    mail/                  # Nodemailer servisi
    logger/                # Winston
    response/              # responder, ApiError, hata kataloğu
  types/                   # Request ve response tipleri
prisma/
  schema.prisma            # User modeli ve Role enum'u
  migrations/              # Migration dosyaları
tests/
  setup.ts                 # Her testten önce kullanıcı tablosunu temizler
  e2e/                     # Uçtan uca testler
.github/workflows/         # CI/CD
```

## İstek akışı

`src/app.ts` içindeki middleware sırası:

1. `requestId`: Her isteğe benzersiz bir kimlik verir.
2. `/api/health`: Sağlık uçları buradan yönlenir. Rate limit ve HTTP logunun dışında kalır.
3. `morgan`: HTTP logu.
4. `helmet`: Güvenlik başlıkları.
5. `cors`: İzinli origin'ler `CORS_ORIGINS` ile belirlenir.
6. `cookie-parser`: Refresh token cookie'sini okur.
7. `generalLimiter`: 15 dakikada 100 istek.
8. `express.json()` ve `express.urlencoded()`: Gövde ayrıştırma.
9. `/api-docs`: Swagger arayüzü (yalnızca `ENABLE_SWAGGER` açıksa).
10. Rotalar, ardından `notFound` ve merkezi `errorHandler`.

### Response standardı

```json
{
  "success": true,
  "requestId": "1ea07012-b564-...",
  "timestamp": "2026-04-17T17:42:11.941Z",
  "version": "v1",
  "data": {}
}
```

Hatalar aynı alanları taşır, `data` yerine `error` döner:

```json
{
  "success": false,
  "requestId": "...",
  "timestamp": "...",
  "version": "v1",
  "error": { "code": "UNAUTHORIZED", "message": "...", "details": [] }
}
```

Hatalar servis katmanında `throw Errors.<ad>()` ile fırlatılır. Kodlar ve mesajlar `src/utils/response/errors.ts` içinde toplanır.

### Doğrulama

`validate(schema)` middleware'i `body`, `query` ve `params` alanlarını Zod şemasıyla doğrular. Doğrulanan gövde isteğe geri yazılır, şemada olmayan alanlar atılır.

## API uçları

| Method | Endpoint | Açıklama | Yetki |
|---|---|---|---|
| GET | `/api` | API çalışıyor yanıtı | Açık |
| GET | `/api/health/live` | Süreç ayakta mı | Açık |
| GET | `/api/health` | Veritabanı ve Redis dahil sağlık durumu | Açık |
| POST | `/api/auth/register` | Kayıt | Açık |
| POST | `/api/auth/login` | Giriş | Açık |
| GET | `/api/auth/refresh` | Yeni access token (cookie yenilenir) | Cookie |
| POST | `/api/auth/logout` | Çıkış | Cookie |
| POST | `/api/auth/verify-email` | E-posta adresini token ile doğrulama | Açık |
| POST | `/api/auth/resend-verification` | Doğrulama e-postasını yeniden gönderme | Açık |
| POST | `/api/auth/forgot-password` | Şifre sıfırlama e-postası isteme | Açık |
| POST | `/api/auth/reset-password` | Token ile yeni şifre belirleme | Açık |
| GET | `/api/users` | Kullanıcı listesi | Bearer + ADMIN, EDITOR |
| GET | `/api/users/profile` | Giriş yapan kullanıcının profili | Bearer + ADMIN, EDITOR |
| PUT | `/api/users/:id` | Kullanıcı güncelleme (`email`, `password`, `role`, `isActive`) | Bearer + ADMIN |
| DELETE | `/api/users/:id` | Kullanıcı silme | Bearer + ADMIN |

Etkileşimli dokümantasyon `/api-docs` adresindedir.

## Kimlik doğrulama akışları

**Giriş.** E-posta ve şifre doğrulanır, pasif hesaplar reddedilir (`REQUIRE_EMAIL_VERIFICATION` açıksa doğrulanmamış hesaplar da). Yanıtta access token döner. Refresh token yalnızca `httpOnly` ve `sameSite=strict` bir cookie'de (`jwt`) taşınır, veritabanında SHA-256 özeti saklanır.

**Refresh.** Cookie'deki refresh token doğrulanır, her çağrıda yeni bir refresh token üretilir ve eskisi geçersiz olur. Yeniden kullanılan eski token reddedilir.

**Çıkış.** Veritabanındaki refresh token temizlenir, cookie silinir (`204`).

**Yetkilendirme.** Korunan rotalar `Authorization: Bearer <token>` başlığı bekler. `requireRole(['ADMIN'])` rotayı role göre kısıtlar. Roller `ADMIN`, `EDITOR` ve `USER`'dır.

**E-posta doğrulama.** Kayıt sırasında rastgele bir token üretilir. E-postaya token'ın kendisi gider, veritabanında yalnızca özeti ve son kullanma tarihi (24 saat) tutulur. Bağlantı `FRONTEND_URL/verify-email?token=...` adresine gider, frontend token'ı `POST /api/auth/verify-email` ucuna gönderir. Token tek kullanımlıktır.

**Şifre sıfırlama.** `POST /api/auth/forgot-password` ile 1 saat geçerli bir token e-postayla gönderilir (`FRONTEND_URL/reset-password?token=...`). Frontend token ve yeni şifreyi `POST /api/auth/reset-password` ucuna gönderir. Başarılı sıfırlamada tüm açık oturumlar kapanır. `forgot-password` ve `resend-verification` hesap olsa da olmasa da aynı yanıtı döner.

**Rate limit.** Girişte yalnızca başarısız denemeler sayılır (saatte 5). Kayıt, şifremi unuttum ve doğrulama e-postasını yeniden gönderme uçları saatte 5 istekle, `verify-email` ve `reset-password` başarısız denemelerde saatte 10 istekle sınırlıdır.

**E-posta gönderimi.** E-postalar isteği bekletmemek için BullMQ kuyruğuyla gönderilir. Gönderim başarısız olursa görev üstel bekleme ile yeniden denenir (varsayılan 5 deneme: 5, 10, 20, 40 saniye). Hatalı görevler 7 gün Redis'te kalır. Redis yanıt vermiyorsa kayıt ve şifre sıfırlama istekleri takılmaz, hata loglanır.

## Sağlık kontrolü

- `GET /api/health/live`: Yalnızca sürecin ayakta olduğunu söyler. Docker `HEALTHCHECK` ve Kubernetes `livenessProbe` için uygundur.
- `GET /api/health`: PostgreSQL ve Redis'e 2 saniyelik zaman aşımıyla bakar. Her ikisi de çalışıyorsa `200`, biri bile kapalıysa `503` ve `status: degraded` döner. `readinessProbe` için uygundur.

```json
{
  "success": true,
  "data": { "status": "degraded", "uptime": 412, "checks": { "database": "up", "redis": "down" } }
}
```

## Veritabanı ve Prisma

Prisma client `src/utils/prisma.ts` içinde `@prisma/adapter-pg` ile oluşturulur ve `src/generated/prisma` altına üretilir (git'e eklenmez, `npx prisma generate` ile yeniden oluşturulur).

`User` modeli kimlik bilgilerini, profil alanlarını, refresh token özetini, e-posta doğrulama ve şifre sıfırlama alanlarını, hesap durumunu (`isActive`) ve tercihleri içerir. ID olarak UUID v7 kullanılır.

Şemayı değiştirdikten sonra yeni bir migration üretmek için:

```bash
npx prisma migrate dev --name degisiklik_adi
```

Canlıda migration'lar `npm run start:prod` ile uygulanır.

## Testler

Testler Vitest ve Supertest ile yazılmıştır ve gerçek bir PostgreSQL ile Redis kullanır. `tests/setup.ts` her testten önce kullanıcı tablosunu temizler, bu yüzden test dosyaları sırayla çalışır.

```bash
npm run test:prepare   # .env.test ile test veritabanını hazırlar
npm test               # izleme modu
npm run test:ci        # tek seferlik çalıştırma
```

Kapsanan alanlar: kayıt ve giriş, refresh token rotasyonu, çıkış, pasif hesap, rol kontrolü, kullanıcı güncelleme, rate limit, e-posta doğrulama, şifre sıfırlama, e-posta yeniden deneme, sağlık kontrolü ve Redis kapalıyken davranış.

## CI/CD

`.github/workflows/ci-cd.yml` iki iş içerir:

- **`test`:** Her pull request'te ve `master` dalındaki her push'ta çalışır. PostgreSQL 15 ve Redis 7 servisleriyle bağımlılıkları kurar, Prisma client'ı üretir, migration'ları uygular, tip kontrolü yapar, derler ve testleri çalıştırır.
- **`docker`:** Testler geçtikten sonra Docker imajını derler. `master` dalında ve `v*` etiketlerinde imajı `ghcr.io/<owner>/<repo>` adresine yayınlar (`latest`, commit özeti ve sürüm etiketleriyle). Pull request'lerde imaj yalnızca derlenir.

Akış imajı yayınlar, sunucuya otomatik dağıtım yapmaz.

## Loglama

Loglar `logs/` klasörüne günlük dosyalar olarak yazılır (`error-YYYY-MM-DD.log`, `combined-YYYY-MM-DD.log`). Geliştirme ortamında konsola da basılır. Her log kaydı ilgili isteğin `requestId` değerini taşır, böylece bir yanıttaki `requestId` ile logdaki kayıt eşleştirilebilir.
