require("dotenv").config({ path: __dirname + "/.env" });

const mongoose = require("mongoose");
const app = require("./app");

mongoose.set("strictQuery", true);

const start = async () => {
  if (!process.env.DATABASE) {
    throw new Error("DATABASE is not set. Copy .env.example to .env and add your MongoDB connection string.");
  }
  await mongoose.connect(process.env.DATABASE);
  console.log("MongoDB connected");
  const port = process.env.PORT || 3001;
  app.listen(port, () => console.log(`Server listening on port ${port}`));
};

start().catch((error) => {
  console.error("Could not start the server:", error.message);
  process.exit(1);
});
