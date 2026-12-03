import { Router } from "express";

import {
  getAdminPage,
  registerApplication,
} from "../controllers/admin.controller.js";

const router: Router = Router();

router.get("/admin", getAdminPage);
router.post("/admin/applications", registerApplication);

export default router;
