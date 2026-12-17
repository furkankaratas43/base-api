import express from 'express'
import {userController} from "@/modules/user/user.controller";
import {validate} from "@/middlewares/validate.middleware";
import {idSchema, userUpdateSchema} from "@/modules/user/user.schemas";
import {requireRole} from "@/middlewares/role.middleware";
const router = express.Router();

router.get("/",         requireRole(['ADMIN', 'EDITOR']),   userController.getAllUsers)
router.get("/profile",  requireRole(['ADMIN', 'EDITOR']),   userController.getUserDetail)
router.put("/:id",      requireRole(['ADMIN']),             validate(userUpdateSchema), userController.updateUser)
router.delete("/:id",   requireRole(['ADMIN']),             validate(idSchema), userController.deleteUser)

export default router;