import { z } from 'zod';

export const userUpdateSchema = z.object({
    body: z.object({
        email: z.email({error: "Geçerli bir e-posta adresi giriniz."}),
        password: z.string().min(1, "Şifre alanı boş bırakılamaz.")
    })
});
export const idSchema = z.object({
    params: z.object({
        id: z.uuidv7("Geçerli bir ID formatı değil.")
    })
});