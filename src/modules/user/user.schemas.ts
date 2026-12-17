import { z } from 'zod';
import { passwordSchema } from '@/modules/auth/auth.schemas';

const idParam = z.object({
    id: z.uuidv7({ error: "Geçerli bir ID formatı değil." })
});

export const idSchema = z.object({
    params: idParam
});

// Yalnızca burada tanımlı alanlar güncellenebilir; diğerleri validate middleware'i tarafından atılır
export const userUpdateSchema = z.object({
    params: idParam,
    body: z.object({
        email: z.email({ error: "Geçerli bir e-posta adresi giriniz." }).optional(),
        password: passwordSchema.optional(),
        role: z.enum(['ADMIN', 'EDITOR', 'USER'], { error: "Geçersiz rol." }).optional(),
        isActive: z.boolean({ error: "isActive true/false olmalıdır." }).optional(),
    }).refine((body) => Object.keys(body).length > 0, {
        message: "Güncellenecek en az bir alan gönderilmelidir.",
    })
});
