import { beforeEach } from 'vitest';
import {prisma} from '@/utils/prisma';

// Her bir `it()` veya `test()` bloğu çalışmadan önce bu kod tetiklenir
beforeEach(async () => {
    // Veritabanındaki tüm kullanıcıları siler (Test DB'sinde olduğumuz için güvenli)
    await prisma.user.deleteMany();
});