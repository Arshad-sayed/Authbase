import type { Request, Response } from "express";
import path from "node:path";

import { developerSignInService } from "../services/auth.service.js";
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
      res.locals.userId,
      displayName,
      applicationUrl,
      redirectUri,
    );
    return res.status(201).json(application);
  } catch (error) {
    return res.status(500).json({
      message: error instanceof Error ? error.message : "internal server error",
    });
  }
};

export const DeveloperSignIn = async (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      message: "Email and password are required",
    });
  }

  try {
    const tokens = await developerSignInService(email, password);
    return res.status(200).json(tokens);
  } catch (error) {
    return res.status(401).json({
      message: error instanceof Error ? error.message : "Unable to sign in ",
    });
  }
};
