import { db } from "../db/index.js";
import { usersTable } from "../db/schema.js";
import { eq } from "drizzle-orm";
import crypto from "node:crypto";
import JWT from "jsonwebtoken";
import { PRIVATE_KEY, PUBLIC_KEY } from "../utils/cert.js";
import { decode } from "node:punycode";

const PORT = process.env.PORT ?? 5000;

export async function developerSignInService(email: string, password: string) {
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, email))
    .limit(1);

  if (!user || !user.password || !user.salt) {
    throw new Error("Invalid email or password");
  }

  const hashedPassword = crypto
    .createHash("sha256")
    .update(password + user.salt)
    .digest("hex");

  if (hashedPassword !== user.password) {
    throw new Error("Invalid email or password");
  }

  const accessToken = JWT.sign(
    {
      iss: `http://localhost:${PORT}`,
      sub: user.id,
      email: user.email,
      token_type: "access",
    },
    PRIVATE_KEY,
    { algorithm: "RS256", expiresIn: "1h" },
  );

  const refreshToken = JWT.sign(
    {
      iss: `http://localhost:${PORT}`,
      sub: user.id,
      token_type: "refresh",
    },
    PRIVATE_KEY,
    { algorithm: "RS256", expiresIn: "7d" },
  );

  return {
    access_token: accessToken,
    refresh_token: refreshToken,
    token_type: "Bearer",
    expires_in: 3600,
  };
}

export async function developerRefreshService(refreshToken: string) {
  const decoded = JWT.verify(refreshToken, PUBLIC_KEY, {
    algorithms: ["RS256"],
  }) as {
    sub: string;
    token_type: string;
  };

  if (decoded.token_type !== "refresh") {
    throw new Error("Invalid refresh token");
  }

  const [user] = await db
    .select({ id: usersTable.id, email: usersTable.email })
    .from(usersTable)
    .where(eq(usersTable.id, decoded.sub))
    .limit(1);

  if (!user) {
    throw new Error("Developer account not found");
  }

  const accessToken = JWT.sign(
    {
      iss: `http://localhost:${PORT}`,
      sub: user.id,
      email: user.email,
      token_type: "access",
    },
    PRIVATE_KEY,
    { algorithm: "RS256", expiresIn: "1h" },
  );

  return {
    access_token: accessToken,
    token_type: "Bearer",
    expires_in: 3600,
  };
}
