import dotenv from "dotenv";
dotenv.config();
import http from "http";
import app from "./app.js";
import mongoose from "mongoose";
import "dotenv/config";
const port = process.env.PORT || 5000;
app.set("port", port);

const server = http.createServer(app);

mongoose
  .connect(process.env.DATABASE_URL)
  .then(() => {
    console.log("Successfully connected to Database!");
    server.listen(port, () => {
      console.log(`Server listening on port ${port}`);
    });
  })
  .catch((error) => {
    console.log("Unable to connect to Database!");
    console.error(error);
  });
