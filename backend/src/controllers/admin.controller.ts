import type { Request, Response } from "express";
import path from "node:path";
import { registerApplicationService } from "../services/admin.service.js";

export const getAdminPage = async (req: Request, res: Response) => {
  return res.sendFile(path.resolve("frontend/admin.html"));
};

export const registerApplication = async (req: Request, res: Response) => {
  const { displayName, applicationUrl, redirectUri } = req.body;
  if (!displayName || !applicationUrl || !redirectUri) {
    return res.status(400).json({
      message: "displayName, applicationUrl and redirectUri is required",
    });
  }

  try {
    const application = await registerApplicationService(
      displayName,
      applicationUrl,
      redirectUri,
    );
    return res.status(201).json(application);
  } catch (error) {
    return res
      .status(500)
      .json({
        message:
          error instanceof Error ? error.message : "internal server error",
      });
  }
};
