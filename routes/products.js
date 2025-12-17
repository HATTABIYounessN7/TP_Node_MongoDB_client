import express from "express";
import { db } from "../db.js";

const router = express.Router();
const collection = db.collection("products");

router.get("/", async (req, res) => {
  const { page = 1, limit = 10, category, search, sort = "price" } = req.query;
  const filter = {};

  if (category) {
    filter.category = category;
  }

  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: "i" } },
      { description: { $regex: search, $options: "i" } },
    ];
  }

  const skip = (page - 1) * limit;

  const cursor = collection
    .find(filter)
    .sort({ [sort]: 1 })
    .skip(skip)
    .limit(Number(limit));

  const products = await cursor.toArray();
  const total = await collection.countDocuments(filter);

  res.json({
    total,
    page: Number(page),
    pages: Math.ceil(total / limit),
    products,
  });
});

router.get("/stats", async (req, res) => {
  const stats = await collection
    .aggregate([
      {
        $group: {
          _id: "$category",
          count: { $sum: 1 },
          avgPrice: { $avg: "$price" },
          minPrice: { $min: "$price" },
          maxPrice: { $max: "$price" },
        },
      },
      { $sort: { avgPrice: -1 } },
      {
        $project: {
          "Average Price": "$avgPrice",
          "Minimum Price": "$minPrice",
          "Maximum Price": "$maxPrice",
          "Number of products": "$count",
        },
      },
    ])
    .toArray();

  res.json(stats);
});

router.get("/top-rated", async (req, res) => {
  const products = await collection
    .aggregate([
      { $match: { price: { $gt: 500 } } },
      { $sort: { rating: -1 } },
      { $limit: 5 },
      {
        $project: {
          _id: 0,
          title: 1,
          price: 1,
          rating: 1,
        },
      },
    ])
    .toArray();

  res.json(products);
});

router.get("/brand-stock", async (req, res) => {
  const result = await collection
    .aggregate([
      {
        $group: {
          _id: "$brand",
          totalStock: {
            $sum: "$stock",
          },
          totalValue: {
            $sum: {
              $multiply: ["$price", "$stock"],
            },
          },
        },
      },
    ])
    .toArray();

  res.json(result);
});

export default router;
