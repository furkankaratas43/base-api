import {NextFunction, Response} from "express";
import {AuthRequest} from "@/types";
import {responder} from "@/utils/response/responder";
import {userService} from "@/modules/user/user.service";
import {Errors} from "@/utils/response/errors";

export const userController = {

    getAllUsers: async (req:AuthRequest, res:Response, next: NextFunction) => {
        try {
            const userList = await userService.getAllUsers();
            responder.send(res, { data: userList, meta: { total: userList.length }}, req);
        } catch (error) {
            next(error);
        }
    },

    getUserDetail: async function (req:AuthRequest, res:Response, next: NextFunction) {
        try {
            if (!req.user) {
                responder.fail(res, Errors.tokenExpired(), req)
                return;
            }

            const user = await userService.getUserById(req.user.id);
            responder.send(res, { data: user }, req);
        } catch (error) {
            next(error);
        }
    },

    updateUser: async function (req:AuthRequest, res:Response, next: NextFunction) {
        try {
            if (!req.params.id) {
                responder.fail(res, Errors.missingField(['kullanıcı']), req)
                return;
            }

            const updatedUser =await userService.updateUser(req.params.id.toString(), req.body ,req.id);

            responder.send(res, {data: updatedUser}, req);
        } catch (error) {
            next(error);
        }
    },

    deleteUser: async function (req:AuthRequest, res:Response, next: NextFunction) {
        try {
            if (!req.params.id) {
                responder.fail(res, Errors.missingField(['kullanıcı']), req)
                return;
            }

            await userService.deleteUser(req.params.id.toString(),req.id);

            responder.noContent(res);
        } catch (error) {
            next(error);
        }
    }
}