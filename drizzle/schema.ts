import { pgTable, serial, text, varchar, timestamp, decimal, boolean, pgEnum, index, integer } from "drizzle-orm/pg-core";

// Enums para Postgres
export const roleEnum = pgEnum("role", ["user", "admin"]);
export const operationTypeEnum = pgEnum("operationType", ["alquiler", "venta"]);
export const statusEnum = pgEnum("status", ["nuevo", "contactado", "calificado", "convertido", "descartado"]);

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: roleEnum("role").default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const properties = pgTable("properties", {
  id: serial("id").primaryKey(),
  externalId: varchar("externalId", { length: 255 }).notNull(),
  portal: varchar("portal", { length: 50 }).notNull(),
  title: text("title").notNull(),
  description: text("description"),
  operationType: operationTypeEnum("operationType").notNull(),
  propertyType: varchar("propertyType", { length: 50 }).notNull(),
  price: decimal("price", { precision: 12, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 10 }).default("USD").notNull(),
  area: decimal("area", { precision: 10, scale: 2 }),
  bedrooms: text("bedrooms"),
  bathrooms: text("bathrooms"),
  district: varchar("district", { length: 100 }),
  address: text("address"),
  imageUrl: text("imageUrl"),
  sourceUrl: text("sourceUrl").notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  portalIdx: index("portal_idx").on(table.portal),
  districtIdx: index("district_idx").on(table.district),
}));

export const savedSearches = pgTable("savedSearches", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  operationType: operationTypeEnum("operationType").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const searchHistory = pgTable("searchHistory", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  operationType: operationTypeEnum("operationType").notNull(),
  searchedAt: timestamp("searchedAt").defaultNow().notNull(),
});

export const priceHistory = pgTable("priceHistory", {
  id: serial("id").primaryKey(),
  propertyId: integer("propertyId").references(() => properties.id, { onDelete: "cascade" }).notNull(),
  price: decimal("price", { precision: 12, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 10 }).notNull(),
  recordedAt: timestamp("recordedAt").defaultNow().notNull(),
});

export const favorites = pgTable("favorites", {
  id: serial("id").primaryKey(),
  userId: integer("userId").references(() => users.id, { onDelete: "cascade" }).notNull(),
  propertyId: integer("propertyId").references(() => properties.id, { onDelete: "cascade" }).notNull(),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const alerts = pgTable("alerts", {
  id: serial("id").primaryKey(),
  userId: integer("userId").references(() => users.id, { onDelete: "cascade" }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const alertNotifications = pgTable("alertNotifications", {
  id: serial("id").primaryKey(),
  alertId: integer("alertId").references(() => alerts.id, { onDelete: "cascade" }).notNull(),
  propertyId: integer("propertyId").references(() => properties.id, { onDelete: "cascade" }).notNull(),
  sentAt: timestamp("sentAt").defaultNow().notNull(),
});

export const leads = pgTable("leads", {
  id: serial("id").primaryKey(),
  userId: integer("userId").references(() => users.id, { onDelete: "cascade" }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  status: statusEnum("status").default("nuevo").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const searchCache = pgTable("searchCache", {
  id: serial("id").primaryKey(),
  cacheKey: varchar("cacheKey", { length: 255 }).notNull().unique(),
  portal: varchar("portal", { length: 50 }).notNull(),
  results: text("results").notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// --- EXPORTACIÓN DE TIPOS ---
export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type Property = typeof properties.$inferSelect;
export type InsertProperty = typeof properties.$inferInsert;
export type Favorite = typeof favorites.$inferSelect;
export type InsertFavorite = typeof favorites.$inferInsert;
export type Alert = typeof alerts.$inferSelect;
export type InsertAlert = typeof alerts.$inferInsert;
export type AlertNotification = typeof alertNotifications.$inferSelect;
export type InsertAlertNotification = typeof alertNotifications.$inferInsert;
export type Lead = typeof leads.$inferSelect;
export type InsertLead = typeof leads.$inferInsert;
export type SavedSearch = typeof savedSearches.$inferSelect;
export type InsertSavedSearch = typeof savedSearches.$inferInsert;
export type SearchHistory = typeof searchHistory.$inferSelect;
export type InsertSearchHistory = typeof searchHistory.$inferInsert;
export type SearchCache = typeof searchCache.$inferSelect;
export type InsertSearchCache = typeof searchCache.$inferInsert;