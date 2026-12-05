import { db } from "../db/index.js";
import { usersTable } from "../db/schema.js";
import { eq } from "drizzle-orm";
import crypto from "node:crypto";
import JWT from "jsonwebtoken";
import { PRIVATE_KEY } from "../utils/cert.js";