import { MongoClient } from "mongodb";
import fetch from "node-fetch";
import dotenv from "dotenv";

dotenv.config();

const client = new MongoClient(process.env.MONGO_URI);

const db = client.db(process.env.DB_NAME);
const collection = db.collection("products");

const response = await fetch("https://dummyjson.com/products");
const data = await response.json();

await collection.deleteMany({});
await collection.insertMany(data.products);

console.log("Database seeded.");
process.exit();
