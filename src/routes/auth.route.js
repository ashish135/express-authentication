import { Router } from "express";
import * as AuthController from "../controller/auth.controller.js";

const authRouter = Router();

authRouter.get('/me', AuthController.me)
authRouter.post('/register', AuthController.register)
authRouter.get('/verify-email', AuthController.verifyEmail)
authRouter.post('/verify-email', AuthController.verifyEmail)
authRouter.post('/login', AuthController.login)
authRouter.get('/refresh-token', AuthController.refreshToken)
authRouter.get('/logout', AuthController.logout)
authRouter.get('/logout-all', AuthController.logoutAll)

export default authRouter;