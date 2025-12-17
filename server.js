import express from "express";
import { connectDB } from "./db.js";
import productsRoutes from "./routes/products.js";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

await connectDB();

app.use("/api/products", productsRoutes);

app.listen(process.env.PORT, () =>
  console.log(`Server running on port ${process.env.PORT}`)
);
