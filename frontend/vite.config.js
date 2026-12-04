import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  return {
    define: {
      "import.meta.env.BACKEND_URL": JSON.stringify(env.BACKEND_URL),
    },
  };
});