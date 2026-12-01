// Basic real-time chat server: Express serves the web page, Socket.IO delivers messages.
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));

// Keep the last 50 messages per room in memory (a database comes in a later step).
const history = {};

io.on("connection", (socket) => {
  socket.on("join", ({ name, room }) => {
    name = String(name || "").trim().slice(0, 30);
    room = String(room || "").trim().slice(0, 30) || "general";
    if (!name) return;

    socket.data.name = name;
    socket.data.room = room;
    socket.join(room);

    socket.emit("history", history[room] || []);
    socket.to(room).emit("system", `${name} joined`);
  });

  socket.on("message", (text) => {
    const { name, room } = socket.data;
    text = String(text || "").trim().slice(0, 1000);
    if (!name || !text) return;

    const msg = { name, text, time: Date.now() };
    (history[room] ||= []).push(msg);
    if (history[room].length > 50) history[room].shift();

    io.to(room).emit("message", msg);
  });

  socket.on("typing", () => {
    const { name, room } = socket.data;
    if (name) socket.to(room).emit("typing", name);
  });

  socket.on("disconnect", () => {
    const { name, room } = socket.data;
    if (name) socket.to(room).emit("system", `${name} left`);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Chat running at http://localhost:${PORT}`));
