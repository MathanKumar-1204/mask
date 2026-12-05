import mongoose from "mongoose";

export class DbUnavailableError extends Error {
  constructor(message = "Database is not configured") {
    super(message);
    this.name = "DbUnavailableError";
    this.status = 503;
  }
}

export function isDbConfigured() {
  return !!process.env.MONGODB_URI;
}

// Reuse the connection across hot reloads and serverless invocations.
const cached = globalThis.__templeRushMongo || (globalThis.__templeRushMongo = { conn: null, promise: null });

export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new DbUnavailableError();
  if (cached.conn) return cached.conn;
  if (!cached.promise) {
    cached.promise = mongoose
      .connect(uri, {
        dbName: process.env.MONGODB_DB || "temple-rush",
        bufferCommands: false,
        serverSelectionTimeoutMS: 8000,
        maxPoolSize: 10,
      })
      .then((m) => m)
      .catch((err) => {
        cached.promise = null;
        throw new DbUnavailableError(`Database connection failed: ${err.message}`);
      });
  }
  cached.conn = await cached.promise;
  return cached.conn;
}
