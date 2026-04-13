import {prisma} from "@/utils/prisma";
import {Errors} from "@/utils/response/errors";
import {logger} from "@/utils/logger/winston";
import argon2 from "argon2";


export const userService = {

    async getAllUsers() {
        return prisma.user.findMany({
            select: {
                id: true,
                email: true,
                role: true
            }
        });
    },

    async getUserById(id: string) {
        return prisma.user.findUnique({
            where: {
                id: id
            },
            select: {
                id: true,
                email: true,
                role: true,
                createdAt: true,
                updatedAt: true,
            }
        });
    },

    async updateUser(userId: string, data: { email?: string; password?: string; role?: string }, requestId: string) {
        const existingUser = await prisma.user.findUnique({ where: { id: userId } });
        if (!existingUser) {
            throw Errors.notFound('Kullanıcı');
        }

        // 2. Eğer e-posta güncelleniyorsa, bu e-posta başkasına ait mi diye bak
        if (data.email && data.email !== existingUser.email) {
            const emailTaken = await prisma.user.findUnique({ where: { email: data.email } });
            if (emailTaken) {
                throw Errors.conflict('email');
            }
        }

        const updateData: any = { ...data };
        if (data.password) {
            updateData.password = await argon2.hash(data.password);
        }

        const updatedUser =await prisma.user.update({
            where: {id: userId},
            data: updateData
        })

        logger.info({ message: 'Kullanıcı güncellendi', requestId, userId: userId })

        // 6. Güvenlik: Şifre ve Token'ı dışarı sızdırma
        const { password: _, refreshToken: __, ...safeUser } = updatedUser;

        return safeUser;
    },

    async deleteUser(id: string, requestId: string) {
        const user = await prisma.user.findUnique({ where: { id }});
        if (!user) throw Errors.notFound('Kullanıcı');

        await prisma.user.delete({ where: { id }})

        // İş logu — requestId ile ilişkilendir
        logger.info({ message: 'Kullanıcı silindi', requestId, userId: id })
    }

}