interface FormatDateOptions {
    date?: Date | string | number;
    format?: string;
    timezone?: string;
}

/**
 * Tarihi istenen formatta döndürür.
 *
 * @param options.date     - Tarih (varsayılan: şimdiki zaman)
 * @param options.format   - Format string (varsayılan: "YYYY-MM-DD HH:mm:ss")
 * @param options.timezone - IANA timezone (varsayılan: sistem timezone'u)
 *
 * Desteklenen token'lar:
 *   YYYY  → 4 haneli yıl            YY    → 2 haneli yıl
 *   MM    → 2 haneli ay             M     → sıfırsız ay
 *   MMMM  → tam ay adı (TR)         MMM   → kısa ay adı (TR)
 *   DD    → 2 haneli gün            D     → sıfırsız gün
 *   HH    → 2 haneli saat (24s)     H     → sıfırsız saat
 *   hh    → 2 haneli saat (12s)     h     → sıfırsız saat (12s)
 *   mm    → 2 haneli dakika         m     → sıfırsız dakika
 *   ss    → 2 haneli saniye         s     → sıfırsız saniye
 *   SSS   → milisaniye (3 hane)
 *   A     → ÖÖ/ÖS                  a     → öö/ös
 *   dddd  → tam gün adı (TR)        ddd   → kısa gün adı (TR)
 *   Z     → UTC offset (+03:00)     ZZ    → sıfırsız offset (+0300)
 *   X     → Unix timestamp (sn)     x     → Unix timestamp (ms)
 */
export default function formatDate({
                        date = new Date(),
                        format = "YYYY-MM-DD HH:mm:ss",
                        timezone = Intl.DateTimeFormat().resolvedOptions().timeZone,
                    }: FormatDateOptions = {}): string {
    const d = new Date(date);

    if (isNaN(d.getTime())) {
        throw new Error(`Geçersiz tarih: "${date}"`);
    }

    // --- Türkçe isimler ---
    const TR_DAYS_LONG: Readonly<string[]> = [
        "Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi",
    ];

    const TR_DAYS_SHORT: Readonly<string[]> = [
        "Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt",
    ];

    const TR_MONTHS_LONG: Readonly<string[]> = [
        "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
        "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
    ];

    const TR_MONTHS_SHORT: Readonly<string[]> = [
        "Oca", "Şub", "Mar", "Nis", "May", "Haz",
        "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara",
    ];

    // --- Timezone'a göre parçaları çek ---
    const parts = new Intl.DateTimeFormat("tr-TR", {
        timeZone: timezone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
        fractionalSecondDigits: 3,
    }).formatToParts(d);

    const getPart = (type: Intl.DateTimeFormatPartTypes): string =>
        parts.find((p) => p.type === type)?.value ?? "";

    const year   = getPart("year");
    const month  = getPart("month");
    const day    = getPart("day");
    let   hour   = getPart("hour");
    const minute = getPart("minute");
    const second = getPart("second");
    const ms     = getPart("fractionalSecond").padStart(3, "0");

    // "24:xx" → "00:xx" edge-case
    if (hour === "24") hour = "00";

    const hourNum  = parseInt(hour, 10);
    const hour12   = String(hourNum % 12 || 12).padStart(2, "0");
    const monthIdx = parseInt(month, 10) - 1;

    // --- UTC offset hesapla ---
    const toLocal = (tz: string) =>
        new Date(d.toLocaleString("en-US", { timeZone: tz }));

    const diffMin = Math.round((toLocal(timezone).getTime() - toLocal("UTC").getTime()) / 60_000);
    const sign    = diffMin >= 0 ? "+" : "-";
    const absDiff = Math.abs(diffMin);
    const offH    = String(Math.floor(absDiff / 60)).padStart(2, "0");
    const offM    = String(absDiff % 60).padStart(2, "0");

    // Gün indeksini timezone'daki yerel tarihe göre al
    const dayIndex = toLocal(timezone).getDay();

    // --- Token haritası ---
    const tokens: Readonly<Record<string, string>> = {
        YYYY: year,
        YY:   year.slice(-2),
        MMMM: TR_MONTHS_LONG[monthIdx],
        MMM:  TR_MONTHS_SHORT[monthIdx],
        MM:   month,
        M:    String(monthIdx + 1),
        DD:   day,
        D:    String(parseInt(day, 10)),
        HH:   hour,
        H:    String(hourNum),
        hh:   hour12,
        h:    String(hourNum % 12 || 12),
        mm:   minute,
        m:    String(parseInt(minute, 10)),
        ss:   second,
        s:    String(parseInt(second, 10)),
        SSS:  ms,
        A:    hourNum < 12 ? "ÖÖ" : "ÖS",
        a:    hourNum < 12 ? "öö" : "ös",
        dddd: TR_DAYS_LONG[dayIndex],
        ddd:  TR_DAYS_SHORT[dayIndex],
        Z:    `${sign}${offH}:${offM}`,
        ZZ:   `${sign}${offH}${offM}`,
        X:    String(Math.floor(d.getTime() / 1_000)),
        x:    String(d.getTime()),
    };

    const TOKEN_REGEX = /YYYY|YY|MMMM|MMM|MM|M|DD|D|HH|H|hh|h|mm|m|ss|s|SSS|A|a|dddd|ddd|ZZ|Z|X|x/g;

    return format.replace(TOKEN_REGEX, (match) => tokens[match] ?? match);
}