import { defineConfig } from 'vitest/config';
import * as path from "path";

export default defineConfig({
    test: {
        globals: true,
        environment: 'node',
        // Tüm dosyalar aynı veritabanını kullanır ve setup her testten önce tabloyu temizler; paralel çalışma yarışa yol açar
        fileParallelism: false,
        setupFiles: ['./tests/setup.ts'], // Temizlik dosyamız
    },
    // Vitest'e @ işaretinin src klasörü olduğunu söylüyoruz
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src')
        }
    }
});