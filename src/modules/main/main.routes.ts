import express, { Response } from 'express'
import {AuthRequest} from "@/types";
import {responder} from "@/utils/response/responder";
import {cache} from "@/middlewares/cache.middleware";
const router = express.Router();

router.get("/", cache(86400), (req:AuthRequest, res:Response) => {
    responder.send(res, {data: { message: "Api Çalışıyor!" }}, req);
})

export default router;