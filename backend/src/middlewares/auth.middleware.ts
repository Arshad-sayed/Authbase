import type { Request, Response, NextFunction } from "express";
import JWT from "jsonwebtoken";
import { PUBLIC_KEY } from "../utils/cert.js";
import type { JWTClaims } from "../utils/user-token.js";
import { db } from "../db/index.js";
import { usersTable } from "../db/schema.js";
import { eq } from "drizzle-orm";

export const authenticateDeveloper = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const authorization = req.headers.authorization;

  if (!authorization || !authorization.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  const token = authorization.slice(7);

  try {
    const decoded = JWT.verify(token, PUBLIC_KEY, {
      algorithms: ["RS256"],
    }) as JWTClaims & { token_type?: string };

    if (decoded.token_type === "refresh") {
      return res.status(401).json({
        message: "Access token required",
      });
    }

    const [user] = await db
      .select({ id: usersTable.id })
      .from(usersTable)
      .where(eq(usersTable.id, decoded.sub))
      .limit(1);

    if (!user) {
      return res.status(401).json({
        message: "Developer account not found",
      });
    }

    res.locals.userId = decoded.sub;
    next();
  } catch (error) {
    return res.status(401).json({
      message: "Invalid and expired access token ",
    });
  }
};
