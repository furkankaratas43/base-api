import { ApiError } from '@/utils/response/ApiError'
import { ErrorDetail } from '@/types/response.types'

export const Errors = {

    /*
    * 400 - VALIDATION_ERROR
    *
    * Genellikle gelen verilerin beklenen formatta olmaması durumunda kullanılır. Örneğin, bir kullanıcı kaydı sırasında e-posta alanının geçerli bir e-posta formatında olmaması veya şifrenin belirli bir uzunlukta olmaması gibi durumlarda bu hata döndürülebilir.
    */
    validation: (details: ErrorDetail[]) =>
        new ApiError(400, 'VALIDATION_ERROR', 'Gönderilen veriler doğrulanamadı.', details),

    /*
    * 400 - MISSING_FIELD
    *
    * Zorunlu alanların eksik olduğu durumlarda kullanılır. Örneğin, bir kullanıcı kaydı sırasında e-posta veya şifre alanlarının gönderilmemesi durumunda bu hata döndürülebilir.
    */
    missingField: (fields: string[]) =>
        new ApiError(400, 'MISSING_FIELD', 'Zorunlu alanlar eksik.', fields.map((f) => ({field: f, message: `${f} alanı zorunludur.`}))),

    /*
    * 401 - UNAUTHORIZED
    *
    * Kullanıcının kimliğinin doğrulanmadığı durumlarda kullanılır. Örneğin, bir kullanıcı giriş yapmadan korumalı bir endpoint'e erişmeye çalıştığında bu hata döndürülebilir.
    */
    unauthorized: () =>
        new ApiError(401, 'UNAUTHORIZED', 'Bu işlem için oturum açmanız gerekmektedir.'),

    /*
    * 401 - INVALID_CREDENTIALS
    *
    * Kullanıcının sağladığı kimlik bilgilerinin geçersiz olduğu durumlarda kullanılır. Örneğin, bir kullanıcı yanlış e-posta veya şifre ile giriş yapmaya çalıştığında bu hata döndürülebilir.
    */
    invalidCredentials: () =>
        new ApiError(401, 'INVALID_CREDENTIALS', 'E-posta veya şifre hatalı.'),

    /*
    * 401 - TOKEN_EXPIRED
    *
    * Kullanıcının oturum süresinin dolduğu durumlarda kullanılır. Örneğin, bir kullanıcı uzun süre işlem yapmazsa veya token'ın geçerlilik süresi dolarsa bu hata döndürülebilir.
    */
    tokenExpired: () =>
        new ApiError(401, 'TOKEN_EXPIRED', 'Oturum süreniz dolmuştur. Lütfen yeniden giriş yapınız.'),

    /*
    * 403 - FORBIDDEN
    *
    * Kullanıcının belirli bir kaynağa erişim yetkisi olmadığı durumlarda kullanılır. Örneğin, bir kullanıcı başka bir kullanıcının profil bilgilerine erişmeye çalıştığında veya yönetici yetkisi gerektiren bir işlemi gerçekleştirmeye çalıştığında bu hata döndürülebilir.
    */
    forbidden: () =>
        new ApiError(403, 'FORBIDDEN', 'Bu kaynağa erişim yetkiniz bulunmamaktadır.'),

    /*
    * 403 - ACCOUNT_DISABLED
    *
    * Hesap pasife alındığında (isActive = false) giriş ve token yenileme engellenir.
    */
    accountDisabled: () =>
        new ApiError(403, 'ACCOUNT_DISABLED', 'Hesabınız devre dışı bırakılmıştır.'),

    /*
    * 403 - EMAIL_NOT_VERIFIED
    *
    * REQUIRE_EMAIL_VERIFICATION açıkken e-postasını doğrulamamış kullanıcı giriş yapmaya çalıştığında kullanılır.
    */
    emailNotVerified: () =>
        new ApiError(403, 'EMAIL_NOT_VERIFIED', 'Giriş yapmadan önce e-posta adresinizi doğrulamanız gerekmektedir.'),

    /*
    * 400 - INVALID_TOKEN
    *
    * E-posta doğrulama veya şifre sıfırlama bağlantısındaki token geçersiz, kullanılmış ya da süresi dolmuşsa kullanılır.
    */
    invalidToken: () =>
        new ApiError(400, 'INVALID_TOKEN', 'Bağlantı geçersiz veya süresi dolmuş.'),

    /*
    * 404 - NOT_FOUND
    *
    * İstenen kaynağın sunucuda bulunamadığı durumlarda kullanılır. Örneğin, bir kullanıcı var olmayan bir ürünün detaylarına erişmeye çalıştığında veya yanlış bir URL'ye istek gönderildiğinde bu hata döndürülebilir.
    */
    notFound: (resource = 'Kaynak') =>
        new ApiError(404, 'NOT_FOUND', `${resource} bulunamadı.`),

    /*
    * 410 - GONE
    *
    * İstenen kaynağın sunucuda artık bulunmadığı ve gelecekte de bulunmayacağı durumlarda kullanılır. Örneğin, bir ürün kalıcı olarak silindiğinde veya bir hizmet sona erdiğinde bu hata döndürülebilir.
    */
    gone: () =>
        new ApiError(410, 'GONE', 'Bu kaynak kalıcı olarak silinmiştir.'),

    /*
    * 405 - METHOD_NOT_ALLOWED
    *
    * İstek yapılan HTTP metodunun endpoint tarafından desteklenmediği durumlarda kullanılır. Örneğin, bir kullanıcı GET metodunu desteklemeyen bir endpoint'e GET isteği gönderdiğinde veya POST metodunu desteklemeyen bir endpoint'e POST isteği gönderdiğinde bu hata döndürülebilir.
    */
    methodNotAllowed: (method: string) =>
        new ApiError(405, 'METHOD_NOT_ALLOWED', `${method} metodu bu endpoint için desteklenmemektedir.`),

    /*
    *  413 - PAYLOAD_TOO_LARGE
    *
    * İstek gövdesinin sunucunun kabul edebileceği boyutu aştığı durumlarda kullanılır. Örneğin, bir kullanıcı çok büyük bir dosya yüklemeye çalıştığında veya çok fazla veri içeren bir istek gönderdiğinde bu hata döndürülebilir.
    */
    payloadTooLarge: (limitMb = 10) =>
        new ApiError(413, 'PAYLOAD_TOO_LARGE', `Dosya boyutu ${limitMb} MB sınırını aşmaktadır.`),

    /*
    * 415 - UNSUPPORTED_MEDIA_TYPE
    *
    * İstek gövdesinin sunucunun desteklemediği bir formatta olduğu durumlarda kullanılır. Örneğin, bir kullanıcı JSON formatında veri göndermesi gereken bir endpoint'e XML formatında veri gönderdiğinde veya form-data formatında veri göndermesi gereken bir endpoint'e JSON formatında veri gönderdiğinde bu hata döndürülebilir.
    */
    unsupportedMediaType: () =>
        new ApiError(415, 'UNSUPPORTED_MEDIA_TYPE', "Content-Type 'application/json' olmalıdır."),

    /*
    * 409 - CONFLICT
    *
    * Çakışma durumlarında kullanılır. Örneğin, bir kullanıcı kayıt olmaya çalıştığında ve sağladığı e-posta adresi zaten başka bir kullanıcı tarafından kullanılıyorsa bu hata döndürülebilir.
    */
    conflict: (field: string, message?: string) =>
        new ApiError(409, 'CONFLICT', message ?? `${field} zaten kullanımda.`, [{ field, message: message ?? `Bu ${field} zaten kullanımda.` },]),

    /*
    * 422 - BUSINESS_RULE_VIOLATION
    *
    * İş kurallarına aykırı durumlar için kullanılır. Örneğin, bir siparişin iptal edilebilmesi için belirli bir süre geçmemiş olması gibi.
    */
    businessRule: (message: string, details: ErrorDetail[] = []) =>
        new ApiError(422, 'BUSINESS_RULE_VIOLATION', message, details),

    /*
    * 429 - RATE_LIMIT_EXCEEDED
    *
    * Kullanıcının belirli bir süre içinde çok fazla istek gönderdiği durumlarda kullanılır. Örneğin, bir kullanıcı kısa sürede çok sayıda istek gönderdiğinde veya API'yi aşırı kullandığında bu hata döndürülebilir. Bu durumda, genellikle 'Retry-After' başlığı ile birlikte kaç saniye sonra tekrar denemeleri gerektiği belirtilir.
    */
    rateLimitExceeded: (retryAfterSeconds = 30) =>
        new ApiError(429, 'RATE_LIMIT_EXCEEDED', `İstek limitinizi aştınız. ${retryAfterSeconds} saniye sonra tekrar deneyin.`),

    /*
    * 500 - INTERNAL_ERROR
    *
    * Sunucu tarafında beklenmeyen bir hata oluştuğunda kullanılır. Bu, genellikle kod hataları, veritabanı bağlantı sorunları veya diğer sunucu tarafı sorunlar nedeniyle meydana gelir. Bu hata, kullanıcının yapabileceği bir şey olmadığını ve sorunun sunucu tarafında olduğunu belirtir. Kullanıcıya genellikle daha sonra tekrar denemeleri önerilir.
    */
    internal: () =>
        new ApiError(500, 'INTERNAL_ERROR', 'Bir hata oluştu. Lütfen daha sonra tekrar deneyin.'),

    /*
    * 501 - NOT_IMPLEMENTED
    *
    * İstek yapılan özellik veya endpoint henüz sunucu tarafından desteklenmediğinde kullanılır. Bu, genellikle yeni bir özellik geliştirilirken veya belirli bir işlevsellik henüz tamamlanmadığında meydana gelir. Kullanıcıya bu özelliğin henüz kullanıma açılmadığı ve gelecekte sunulabileceği bilgisi verilir.
    */
    notImplemented: () =>
        new ApiError(501, 'NOT_IMPLEMENTED', 'Bu özellik henüz kullanıma açılmamıştır.'),

    /*
    * 502 - GATEWAY_ERROR
    *
    * Sunucu, isteği yerine getirmek için başka bir sunucuya (örneğin, bir proxy veya yük dengeleyici) erişmeye çalışırken bir hata oluştuğunda kullanılır. Bu, genellikle hedef sunucunun yanıt vermemesi, zaman aşımına uğraması veya hatalı bir yanıt göndermesi durumlarında meydana gelir. Kullanıcıya bağlantı hatası olduğu ve tekrar denemeleri gerektiği bilgisi verilir.
    */
    gateway: () =>
        new ApiError(502, 'GATEWAY_ERROR', 'Bağlantı hatası oluştu. Lütfen tekrar deneyin.'),

    /*
    * 503 - SERVICE_UNAVAILABLE
    *
    * Sunucu, geçici olarak isteği yerine getiremeyecek durumda olduğunda kullanılır. Bu, genellikle sunucunun bakımda olması, aşırı yüklenmesi veya geçici bir sorun yaşaması durumlarında meydana gelir. Kullanıcıya servisin şu anda kullanılamadığı ve belirli bir süre sonra tekrar denemeleri gerektiği bilgisi verilir.
    */
    serviceUnavailable: (retryAfterSeconds = 300) =>
        new ApiError(503, 'SERVICE_UNAVAILABLE', `Servis şu anda bakımdadır. Lütfen ${retryAfterSeconds / 60} dakika sonra tekrar deneyin.`),
} as const