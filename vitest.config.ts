import { defineConfig } from 'vitest/config';
import * as path from "path";

export default defineConfig({
    test: {
        globals: true,
        environment: 'node',
        setupFiles: ['./tests/setup.ts'], // Temizlik dosyamız
    },
    // Vitest'e @ işaretinin src klasörü olduğunu söylüyoruz
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src')
        }
    }
});