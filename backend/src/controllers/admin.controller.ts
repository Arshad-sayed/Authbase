import type { Request, Response } from "express";
import path from "node:path";

import {
  developerSignInService,
  developerRefreshService,
} from "../services/auth.service.js";
import {
  registerApplicationService,
  listApplicationsService,
} from "../services/admin.service.js";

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

export const developerSignIn = async (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      message: "Email and password are required",
    });
  }

  try {
    const tokens = await developerSignInService(email, password);

    res.cookie("developer_refresh_token", tokens.refresh_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "none",
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: "/admin",
    });

    return res.status(200).json({
      access_token: tokens.access_token,
      token_type: tokens.token_type,
      expires_in: tokens.expires_in,
    });
  } catch (error) {
    return res.status(401).json({
      message: error instanceof Error ? error.message : "Unable to sign in ",
    });
  }
};

export const developerRefresh = async (req: Request, res: Response) => {
  const refreshToken = req.cookies?.developer_refresh_token;

  if (!refreshToken) {
    return res.status(401).json({
      message: "Refresh token required",
    });
  }

  try {
    const tokens = await developerRefreshService(refreshToken);
    res.status(200).json(tokens);
  } catch (error) {
    return res.status(401).json({
      message:
        error instanceof Error ? error.message : "unable to refresh token",
    });
  }
};

export const listApplications = async (req: Request, res: Response) => {
  try {
    const applications = await listApplicationsService(res.locals.userId);
    return res.status(200).json({ applications });
  } catch (error) {
    return res.status(500).json({
      message: "Unable to load applications",
    });
  }
};
