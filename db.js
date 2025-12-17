import { MongoClient } from "mongodb";
import dotenv from "dotenv";

dotenv.config();

const client = new MongoClient(process.env.MONGO_URI);
export const db = client.db(process.env.DB_NAME);

export async function connectDB() {
  await client.connect();
  console.log("Connected to MongoDB");
}
