import { Router } from "express";
import { authenticateDeveloper } from "../middlewares/auth.middleware.js";

import {
  getAdminPage,
  registerApplication,
  listApplications,
  developerSignIn,
  developerRefresh,
} from "../controllers/admin.controller.js";

const router: Router = Router();

router.get("/admin", getAdminPage);
router.post("/admin/applications", authenticateDeveloper, registerApplication);
router.post("/admin/sign-in", developerSignIn);
router.post("/admin/refresh", developerRefresh);
router.get("/admin/applications",authenticateDeveloper,listApplications);

export default router;
