
import express from "express";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

const AUTHBASE_URL = "http://localhost:5000";

const { CLIENT_ID, CLIENT_SECRET } = process.env;

if (!CLIENT_ID || !CLIENT_SECRET) {
  throw new Error("CLIENT_ID and CLIENT_SECRET are required in .env");
}

// Home page
app.get("/", (req, res) => {
  res.send(`
    <h1>Authbase Demo Client</h1>
    <p>Successfully connected to the demo client.</p>
    <a href="${AUTHBASE_URL}/o/authenticate?client_id=${CLIENT_ID}">
      Sign in with Authbase
    </a>
  `);
});

// OAuth callback
app.get("/callback", async (req, res) => {
  const { code } = req.query;

  if (!code || typeof code !== "string") {
    return res.status(400).send("Authorization code is missing.");
  }

  try {
    const response = await fetch(`${AUTHBASE_URL}/o/tokeninfo`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        code,
        client_secret: CLIENT_SECRET,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json(data);
    }

    console.log("Token exchange successful!");

    // Ask Authbase who this user is, using the access token.
    const userResponse = await fetch(`${AUTHBASE_URL}/o/userinfo`, {
      headers: { Authorization: `Bearer ${data.access_token}` },
    });
    const user = await userResponse.json();

    if (!userResponse.ok) {
      return res.status(userResponse.status).json(user);
    }

    res.send(`
      <h1>Welcome, ${user.name}!</h1>
      <p>Email: ${user.email}</p>
      <p>User ID: ${user.sub}</p>
    `);
  } catch (error) {
    console.error("Token exchange failed:", error);
    res.status(500).send("Something went wrong during authentication.");
  }
});

app.listen(PORT, () => {
  console.log(`Demo client running at http://localhost:${PORT}`);
});
