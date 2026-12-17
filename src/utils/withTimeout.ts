// Verilen işlem süre içinde bitmezse reddeder.
// Redis veya veritabanı yanıt vermediğinde isteğin sonsuza kadar asılı kalmasını önlemek için kullanılır.
export function withTimeout<T>(promise: Promise<T>, ms: number, label = 'İşlem'): Promise<T> {
    let timer: NodeJS.Timeout;
    const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} ${ms} ms içinde tamamlanamadı.`)), ms);
    });
    return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}
