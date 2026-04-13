import express, { Response } from 'express'
import {AuthRequest} from "@/types";
import {responder} from "@/utils/response/responder";
const router = express.Router();

router.get("/", (req:AuthRequest, res:Response) => {
    responder.send(res, {data: { message: "Api Çalışıyor!" }}, req);
})

export default router;