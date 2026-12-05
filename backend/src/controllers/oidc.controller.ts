import { type Request, type Response } from "express";
import jose from "node-jose";
import { PUBLIC_KEY } from "../utils/cert.js";
import { db } from "../db/index.js";
import {
  applicationsTable,
  usersTable,
  authorizationCodesTable,
} from "../db/schema.js";
import { eq } from "drizzle-orm";
import path from "node:path";
import crypto, { Certificate } from "node:crypto";
import { usersSync } from "drizzle-orm/neon";
import {
  DuplicateEmailError,
  isUniqueViolation,
  signInService,
  signUpService,
  tokenExchangeService,
  userInfoService,
} from "../services/oidc.service.js";

export const getOpenIdConfiguration = async (req: Request, res: Response) => {
  const PORT = process.env.PORT ?? 5000;

  const metaData = {
    issuer: `http://localhost:${PORT}`,
    authorization_endpoint: `http://localhost:${PORT}/o/authenticate`,
    userinfo_endpoint: `http://localhost:${PORT}/o/userinfo`,
    jwks_uri: `http://localhost:${PORT}/.well-known/jwks.json`,
    token_endpoint: `http://localhost:${PORT}/o/tokeninfo`,
  };

  res.json(metaData);
};

export const getJWKS = async (req: Request, res: Response) => {
  const key = await jose.JWK.asKey(PUBLIC_KEY, "pem");

  res.json({ keys: [key.toJSON()] });
};

export const getAuthenticatePage = async (req: Request, res: Response) => {
  const { client_id } = req.query;

  if (!client_id || typeof client_id !== "string") {
    return res.status(400).json({ message: "clientId is required" });
  }

  const [application] = await db
    .select()
    .from(applicationsTable)
    .where(eq(applicationsTable.clientId, client_id));

  if (!application) {
    return res.status(404).json({ message: "Application not found" });
  }

  return res.sendFile(path.resolve("../frontend/signin.html"));
};

export const signIn = async (req: Request, res: Response) => {
  const { email, password, client_id } = req.body;

  if (!client_id || typeof client_id !== "string") {
    return res.status(400).json({ message: "client_id is required" });
  }
  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }
  try {
    const redirectUri = await signInService(email, password, client_id);
    return res.status(200).json({ redirect: redirectUri });
  } catch (error) {
    return res.status(500).json({
      message: error instanceof Error ? error.message : "internal server error",
    });
  }
};

export const signUp = async (req: Request, res: Response) => {
  const { firstName, lastName, email, password } = req.body;
  if (!firstName || !email || !password) {
    return res
      .status(400)
      .json({ message: "Firstname , email and password are required" });
  }
  try {
    const createUser = await signUpService(
      firstName,
      lastName,
      email,
      password,
    );
    return res.status(201).json(createUser);
  } catch (error) {
    if (error instanceof DuplicateEmailError || isUniqueViolation(error)) {
      return res.status(409).json({
        message:
          "An account with this email already exists. Please sign in instead.",
      });
    }
    return res.status(500).json({
      message: "Unable to create your account. Please try again later.",
    });
  }
};

export const tokenExchange = async (req: Request, res: Response) => {
  const { code, client_secret } = req.body;

  if (!code || !client_secret) {
    return res
      .status(400)
      .json({ message: "code and client_secret are required" });
  }
  try {
    const userTokenExchange = await tokenExchangeService(code, client_secret);
    return res.status(200).json(userTokenExchange);
  } catch (error) {
    return res.status(500).json({
      message: error instanceof Error ? error.message : "internal server error",
    });
  }
};

export const userInfo = async (req: Request, res: Response) => {
  const authorization = req.headers.authorization;
  if (!authorization || !authorization.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "unauthorized",
    });
  }
  const token = authorization.slice(7);

  try {
    const userDetails = await userInfoService(token);
    return res.status(200).json(userDetails);
  } catch (error) {
    return res
      .status(401)
      .json({
        message: error instanceof Error ? error.message : "unaAthorized",
      });
  }
};
