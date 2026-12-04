import express, { type Express } from "express";
import path from "node:path";
import oidcRouter from "./routes/oidc.routes.js";
import adminRouter from "./routes/admin.routes.js";

const app: Express = express();

app.use(express.json());
app.use(express.static(path.resolve("frontend")));
app.use(oidcRouter);
app.use(adminRouter);
// hello route
app.get("/", (req, res) => res.json({ message: "Hello from Auth server" }));

// health Route
app.get("/health", (req, res) => {
  res.json({ message: "server is healthy", healthy: true });
});

export default app;
