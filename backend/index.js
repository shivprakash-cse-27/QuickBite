import express from "express";
import dotenv from "dotenv";
dotenv.config();
import connectDB from "./config/db.js";
import cookieParser from "cookie-parser";
import authRouter from "./routes/auth.routes.js";
import cors from "cors";
import userRouter from "./routes/user.routes.js";
import itemRouter from "./routes/item.routes.js";
import shopRouter from "./routes/shop.routes.js";
import orderRouter from "./routes/order.routes.js";
import http from "http";
import { Server } from "socket.io";
import { socketHandler } from "./socket.js";

const app = express();
const server = http.createServer(app)

const allowedOrigins = Array.from(
  new Set([
    "http://localhost:5173",
    "https://quickbite-vcji.onrender.com",
    process.env.FRONTEND_URL?.replace(/\/$/, ""),
  ].filter(Boolean))
);

const corsOptions = {
  origin: allowedOrigins,
  credentials: true,
};

const io = new Server(server, {
  cors: corsOptions,
});

app.set("io", io);

const port = process.env.PORT || 5000;

app.use(cors(corsOptions));
///1:24:20
app.use(express.json());
app.use(cookieParser());
app.use("/api/auth", authRouter);
app.use("/api/user", userRouter);
app.use("/api/shop", shopRouter);
app.use("/api/item", itemRouter);
app.use("/api/order", orderRouter);


socketHandler(io)

server.listen(port, () => {
  connectDB();
  console.log(` Server running on http://localhost:${port}`);
});

app.get("/", (req, res) => res.send("Working server!"));
