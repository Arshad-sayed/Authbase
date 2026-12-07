import { db } from "../db/index.js";
import { applicationsTable } from "../db/schema.js";
import crypto from "node:crypto";
import { desc, eq } from "drizzle-orm";

export async function registerApplicationService(
  ownerId: string,
  displayName: string,
  applicationUrl: string,
  redirectUri: string,
) {
  const clientId = crypto.randomBytes(16).toString("hex");
  const clientSecret = crypto.randomBytes(32).toString("hex");
  const hashedClientSecret = crypto
    .createHash("sha256")
    .update(clientSecret)
    .digest("hex");

  await db.insert(applicationsTable).values({
    ownerId,
    displayName,
    applicationUrl,
    redirectUri,
    clientId,
    clientSecret: hashedClientSecret,
  });

  return {
    message: "Application registered successfully",
    clientId,
    clientSecret,
  };
}

export async function listApplicationsService(ownerId: string) {
  return db
    .select({
      displayName: applicationsTable.displayName,
      applicationUrl: applicationsTable.applicationUrl,
      redirectUri: applicationsTable.redirectUri,
      clientId: applicationsTable.clientId,
      createdAt: applicationsTable.createdAt,
    })
    .from(applicationsTable)
    .where(eq(applicationsTable.ownerId, ownerId))
    .orderBy(desc(applicationsTable.createdAt));
}
