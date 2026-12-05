import { Router } from "express";
import { authenticateDeveloper } from "../middlewares/auth.middleware.js";

import {
  getAdminPage,
  registerApplication,
} from "../controllers/admin.controller.js";

const router: Router = Router();

router.get("/admin", getAdminPage);
router.post("/admin/applications", authenticateDeveloper, registerApplication);

export default router;
