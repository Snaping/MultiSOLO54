const express = require('express');
const http = require('http');
const https = require('https');
const fs = require('fs');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');

const app = express();

const PORT = process.env.PORT || 3001;
const HTTPS_PORT = process.env.HTTPS_PORT || 3002;

app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

const rooms = new Map();

const httpServer = http.createServer(app);

let io;
let httpsServer = null;

try {
  const privateKey = fs.readFileSync('key.pem', 'utf8');
  const certificate = fs.readFileSync('cert.pem', 'utf8');
  const credentials = { key: privateKey, cert: certificate };
  httpsServer = https.createServer(credentials, app);
  io = new Server(httpsServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });
  console.log('HTTPS server configured');
} catch (err) {
  console.log('No SSL certificate found, using HTTP only');
  io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });
}

io.on('connection', (socket) => {
  console.log('用户已连接:', socket.id);

  socket.on('join-room', (roomId, userType, userName) => {
    socket.join(roomId);
    socket.userType = userType;
    socket.userName = userName;

    if (!rooms.has(roomId)) {
      rooms.set(roomId, {
        teacher: null,
        students: []
      });
    }

    const room = rooms.get(roomId);

    if (userType === 'teacher') {
      room.teacher = { id: socket.id, name: userName };
    } else {
      room.students.push({ id: socket.id, name: userName });
    }

    socket.to(roomId).emit('user-joined', {
      id: socket.id,
      type: userType,
      name: userName
    });

    socket.emit('room-users', {
      teacher: room.teacher,
      students: room.students.filter(s => s.id !== socket.id)
    });

    console.log(`${userName} (${userType}) 加入房间 ${roomId}`);
  });

  socket.on('offer', (data) => {
    socket.to(data.targetId).emit('offer', {
      offer: data.offer,
      from: socket.id,
      name: socket.userName,
      userType: socket.userType
    });
  });

  socket.on('answer', (data) => {
    socket.to(data.targetId).emit('answer', {
      answer: data.answer,
      from: socket.id
    });
  });

  socket.on('ice-candidate', (data) => {
    socket.to(data.targetId).emit('ice-candidate', {
      candidate: data.candidate,
      from: socket.id
    });
  });

  socket.on('danmaku', (data) => {
    socket.to(data.roomId).emit('danmaku', {
      text: data.text,
      name: socket.userName,
      color: data.color
    });
  });

  socket.on('disconnect', () => {
    console.log('用户已断开连接:', socket.id);

    rooms.forEach((room, roomId) => {
      if (room.teacher && room.teacher.id === socket.id) {
        room.teacher = null;
        socket.to(roomId).emit('user-left', { id: socket.id, type: 'teacher' });
      }

      const studentIndex = room.students.findIndex(s => s.id === socket.id);
      if (studentIndex !== -1) {
        room.students.splice(studentIndex, 1);
        socket.to(roomId).emit('user-left', { id: socket.id, type: 'student' });
      }

      if (!room.teacher && room.students.length === 0) {
        rooms.delete(roomId);
      }
    });
  });
});

httpServer.listen(PORT, () => {
  console.log(`HTTP服务器运行在 http://localhost:${PORT}`);
});

if (httpsServer) {
  httpsServer.listen(HTTPS_PORT, () => {
    console.log(`HTTPS服务器运行在 https://localhost:${HTTPS_PORT}`);
  });
}

console.log('');
console.log('移动端访问说明：');
console.log('1. 确保手机和电脑连接在同一个Wi-Fi网络');
console.log('2. 找到电脑的局域网IP地址（如：192.168.1.100）');
console.log('3. 在手机浏览器中访问：http://电脑IP:3001');
console.log('');
console.log('注意：移动端浏览器需要HTTPS才能访问摄像头和麦克风');
console.log('如需HTTPS，可使用ngrok等工具进行端口转发');
console.log('示例：ngrok http 3001');
