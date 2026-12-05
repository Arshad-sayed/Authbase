import { db } from "../db/index.js";
import { eq } from "drizzle-orm";
import type { JWTClaims } from "../utils/user-token.js";
import { PRIVATE_KEY, PUBLIC_KEY } from "../utils/cert.js";
import JWT from "jsonwebtoken";

const PORT = process.env.PORT ?? 5000;
import {
  usersTable,
  applicationsTable,
  authorizationCodesTable,
} from "../db/schema.js";
import crypto from "node:crypto";
import { emitWarning } from "node:process";
import { getViewConfig } from "drizzle-orm/gel-core";

export class DuplicateEmailError extends Error {
  constructor() {
    super("An account with this email already exists. Please sign in instead.");
    this.name = "DuplicateEmailError";
  }
}

export function isUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }

  const candidate = error as { code?: unknown; cause?: unknown };
  if (candidate.code === "23505") {
    return true;
  }

  return (
    !!candidate.cause &&
    typeof candidate.cause === "object" &&
    (candidate.cause as { code?: unknown }).code === "23505"
  );
}

export async function signInService(
  email: string,
  password: string,
  client_id: string,
) {
  const [application] = await db
    .select()
    .from(applicationsTable)
    .where(eq(applicationsTable.clientId, client_id));

  if (!application) {
    throw new Error("invalid client id ");
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, email))
    .limit(1);

  if (!user || !user.password || !user.salt) {
    throw new Error("invalid email or password");
  }

  const hashedPassword = crypto
    .createHash("sha256")
    .update(password + user.salt)
    .digest("hex");

  if (hashedPassword !== user.password) {
    throw new Error("invalid email or password");
  }

  const code = crypto.randomBytes(32).toString("hex");
  await db.insert(authorizationCodesTable).values({
    code,
    userId: user.id,
    applicationId: application.id,
    expiresAt: new Date(Date.now() + 60 * 1000),
  });

  const redirectUrl = new URL(application.redirectUri);
  redirectUrl.searchParams.set("code", code);
  return redirectUrl.toString();
}

export async function signUpService(
  firstName: string,
  lastName: string | null,
  email: string,
  password: string,
) {
  const [existingUser] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, email))
    .limit(1);

  if (existingUser) {
    throw new DuplicateEmailError();
  }

  const salt = crypto.randomBytes(16).toString("hex");

  const hashedPassword = crypto
    .createHash("sha256")
    .update(password + salt)
    .digest("hex");

  try {
    await db.insert(usersTable).values({
      firstName: firstName,
      lastName: lastName,
      email: email,
      password: hashedPassword,
      salt: salt,
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new DuplicateEmailError();
    }
    throw error;
  }
  return { ok: true };
}

export async function tokenExchangeService(
  code: string,
  client_secret: string,
) {
  const hashedClientSecret = crypto
    .createHash("sha256")
    .update(client_secret)
    .digest("hex");

  const [application] = await db
    .select()
    .from(applicationsTable)
    .where(eq(applicationsTable.clientSecret, hashedClientSecret))
    .limit(1);

  if (!application) {
    throw new Error("invalid client credientials");
  }

  const [authorizationCode] = await db
    .select()
    .from(authorizationCodesTable)
    .where(eq(authorizationCodesTable.code, code))
    .limit(1);

  if (!authorizationCode) {
    throw new Error("invalid authorization code ");
  }

  if (authorizationCode.applicationId !== application.id) {
    throw new Error("Invalid authorization code ");
  }
  if (authorizationCode.expiresAt < new Date()) {
    throw new Error("Authorization code expired");
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, authorizationCode.userId))
    .limit(1);

  if (!user) {
    throw new Error("user not found ");
  }
  const claims: JWTClaims = {
    iss: `http://localhost:${PORT}`,
    sub: user.id,
    email: user.email,
    email_verified: String(user.emailVerified),
    exp: Math.floor(Date.now() / 1000) + 3600,
    given_name: user.firstName ?? "",
    name: [user.firstName, user.lastName].filter(Boolean).join(" "),
    ...(user.profileImageUrl ? { picture: user.profileImageUrl } : {}),
  };

  const accessToken = JWT.sign(claims, PRIVATE_KEY, {
    algorithm: "RS256",
  });

  const refreshTokenClaims = {
    iss: `http://localhost:${PORT}`,
    sub: user.id,
    token_type: "refresh",
    exp: Math.floor(Date.now() / 1000) + 30 * 24 * 60 * 60,
  };

  const refreshToken = JWT.sign(refreshTokenClaims, PRIVATE_KEY, {
    algorithm: "RS256",
  });
  await db
    .delete(authorizationCodesTable)
    .where(eq(authorizationCodesTable.id, authorizationCode.id));

  return {
    access_token: accessToken,
    refresh_token: refreshToken,
    token_type: "Bearer",
    expires_in: 3600,
  };
}

export async function userInfoService(token: string) {
  const tokenVerification = JWT.verify(token, PUBLIC_KEY, {
    algorithms: ["RS256"],
  }) as JWTClaims;

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, tokenVerification.sub));

  if (!user) {
    throw new Error("user not found");
  }

  return {
    sub: user.id,
    email: user.email,
    email_verified: user.emailVerified,
    given_name: user.firstName ?? "",
    family_name: user.lastName ?? "",
    name: [user.firstName, user.lastName].filter(Boolean).join(" "),
    picture: user.profileImageUrl ?? "",
  };
}
