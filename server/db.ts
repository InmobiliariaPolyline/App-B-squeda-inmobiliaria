import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "../drizzle/schema";
import { eq, sql } from "drizzle-orm";

const pool = new pg.Pool({
  connectionString: "postgresql://postgres.djwdhhhegtgyoycdnjgd:Kirito1212006@aws-1-us-east-2.pooler.supabase.com:5432/postgres",
});

export const db = drizzle(pool, { schema });

export async function getUserByOpenId(openId: string) {
  try {
    const results = await db.select().from(schema.users).where(eq(schema.users.openId, openId)).limit(1);
    return results[0] || null;
  } catch (error) {
    return null;
  }
}

/**
 * Gestiona el ingreso multi-usuario. 
 * Ahora guarda el 'role' para diferenciar administradores de usuarios normales.
 */
export async function upsertUser(userData: any) {
  try {
    return await db.insert(schema.users)
      .values({
        ...userData,
        role: userData.role || "user", // Por defecto es usuario normal
      })
      .onConflictDoUpdate({
        target: schema.users.openId,
        set: { 
          ...userData, 
          lastSignedIn: new Date() 
        },
      })
      .returning();
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getPropertyStatsByDistrict() {
  try {
    return await db.select({
      district: schema.properties.district,
      count: sql<number>`count(*)`,
    })
    .from(schema.properties)
    .groupBy(schema.properties.district);
  } catch (error) {
    return [];
  }
}

export async function getGlobalStats() {
  try {
    const pCount = await db.select({ count: sql<number>`count(*)` }).from(schema.properties);
    const uCount = await db.select({ count: sql<number>`count(*)` }).from(schema.users);
    return {
      propertiesCount: pCount[0].count,
      usersCount: uCount[0].count,
    };
  } catch (error) {
    return { propertiesCount: 0, usersCount: 0 };
  }
}