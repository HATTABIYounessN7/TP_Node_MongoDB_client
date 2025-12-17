# TP NodeJS Mongodb Client

## Phase 1 : Initialisation et Connexion

### Configuration du Projet

```bash
mkdir node-api
cd node-api
npm init -y
npm install express mongodb dotenv
npm install -D nodemon
```

### Fichier `.env`

```env
MONGO_URI==mongodb://127.0.0.1:27017
DB_NAME=tp_node_mongo
PORT=3000
```

### Fichier `db.js`

```javascript
import { MongoClient } from "mongodb";
import dotenv from "dotenv";

dotenv.config();

const client = new MongoClient(process.env.MONGO_URI);
export const db = client.db(process.env.DB_NAME);

export async function connectDB() {
  await client.connect();
  console.log("Connected to MongoDB");
}
```

### Fichier `server.js`

```javascript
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
```

### Fichier `seedProducts.js`

```javascript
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
```

### Fichier `package.json`

```json
{
  "name": "nodejs-mongodb-client",
  "version": "1.0.0",
  "scripts": {
    "start": "nodemon server.js",
    "seed": "node scripts/seedProducts.js"
  },
  "type": "module",
  "keywords": [],
  "author": "",
  "license": "ISC",
  "dependencies": {
    "dotenv": "^17.2.3",
    "express": "^5.2.1",
    "mongodb": "^7.0.0",
    "node-fetch": "^3.3.2"
  },
  "devDependencies": {
    "nodemon": "^3.1.11"
  }
}
```

---

## Phase 2 : Routes de Récupération (GET)

### Fichier `routes/products.js`

```javascript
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

export default router;
```

---

## Phase 3 : Requêtes d'Agrégation Avancées

### Exemple 1 : Statistiques par Catégorie

```javascript
// GET /api/products/stats/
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
```

### Exemple 2 : Recherche des Meilleurs/Pires Produits par Notation

```javascript
// GET /api/products/top-rated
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
```

### Exemple 3 : Décomposition par Marque et Prix Total

```javascript
// GET /api/products/brand-stock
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
```

---

## Tests avec cURL

```bash
# Récupérer tous les produits
curl http://localhost:3000/api/products

# Recherche avec filtres
curl "http://localhost:3000/api/products?category=furniture&sort=-price"

# Statistiques par catégorie
curl http://localhost:3000/api/products/stats/category

# Recherche des Meilleurs/Pires Produits par Notation
curl http://localhost:3000/api/products/top-rated

# Décomposition par Marque et Prix Total
curl "http://localhost:3000/api/products/brand-stock"
```

---
