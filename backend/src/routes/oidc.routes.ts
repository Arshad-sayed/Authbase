import { Router } from "express";
import {
  getOpenIdConfiguration,
  getJWKS,
  getAuthenticatePage,
  signIn,
  signUp,
  tokenExchange,
  userInfo
} from "../controllers/oidc.controller.js";

const router: Router = Router();

router.get("/.well-known/openid-configuration", getOpenIdConfiguration);

router.get("/.well-known/jwks.json", getJWKS);
router.get("/o/authenticate", getAuthenticatePage);
router.post("/o/authenticate/sign-in", signIn);
router.post("/o/authenticate/sign-up", signUp);
router.post("/o/tokeninfo", tokenExchange);
router.get("/o/userinfo", userInfo);

export default router;
