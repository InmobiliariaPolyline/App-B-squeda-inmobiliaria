import { defineConfig } from "drizzle-kit";
export default defineConfig({
  schema: "./drizzle/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    // Pon tu URL de Supabase AQUÍ entre las comillas (no olvides tu contraseña real)
    url:"postgresql://postgres.djwdhhhegtgyoycdnjgd:Kirito1212006@aws-1-us-east-2.pooler.supabase.com:5432/postgres",
  },
});