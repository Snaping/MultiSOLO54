const socket = io();

let localStream;
let screenStream;
let peerConnections = new Map();
let remoteStreams = new Map();
let currentRoomId;
let currentUserType;
let currentUserName;
let audioEnabled = true;
let videoEnabled = true;
let isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

console.log('Is Mobile:', isMobile);
console.log('Navigator userAgent:', navigator.userAgent);

const iceServers = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.services.mozilla.com:3478' }
  ]
};

function updateConnectionStatus(connected) {
  const statusDot = document.getElementById('connection-status');
  if (statusDot) {
    statusDot.style.background = connected ? '#4CAF50' : '#ff4757';
  }
}

function updateMainVideoLabel(text) {
  const label = document.getElementById('main-video-label');
  if (label) {
    label.textContent = text;
  }
}

async function getMediaStream() {
  console.log('Attempting to get media stream...');
  
  const audioConstraints = {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true
  };
  
  const videoConstraints = isMobile 
    ? {
        facingMode: 'environment',
        width: { ideal: 640, max: 1280 },
        height: { ideal: 480, max: 720 }
      }
    : {
        facingMode: 'user',
        width: { ideal: 1280, max: 1920 },
        height: { ideal: 720, max: 1080 }
      };

  const constraints = {
    audio: audioConstraints,
    video: videoConstraints
  };

  console.log('Media constraints:', JSON.stringify(constraints));

  try {
    const stream = await navigator.mediaDevices.getUserMedia(constraints);
    console.log('Successfully got media stream:', stream);
    console.log('Video tracks:', stream.getVideoTracks());
    console.log('Audio tracks:', stream.getAudioTracks());
    return stream;
  } catch (err) {
    console.error('Failed to get media stream with video:', err);
    
    try {
      console.log('Retrying with audio only...');
      const audioOnlyStream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraints, video: false });
      console.log('Successfully got audio-only stream:', audioOnlyStream);
      return audioOnlyStream;
    } catch (audioErr) {
      console.error('Failed to get audio-only stream:', audioErr);
      throw audioErr;
    }
  }
}

async function handleJoinRoom() {
  console.log('Join button clicked');
  
  const roomId = document.getElementById('roomId').value.trim();
  const userName = document.getElementById('userName').value.trim();
  const userType = document.getElementById('userType').value;

  if (!roomId) {
    alert('请输入房间号');
    return;
  }

  if (!userName) {
    alert('请输入用户名');
    return;
  }

  currentRoomId = roomId;
  currentUserType = userType;
  currentUserName = userName;

  document.getElementById('room-title').textContent = `房间: ${roomId}`;

  try {
    console.log('Getting media stream...');
    localStream = await getMediaStream();
    console.log('Got local stream, setting to video element');
    
    const localVideo = document.getElementById('local-video');
    if (localVideo) {
      localVideo.srcObject = localStream;
      console.log('Local video element updated');
    } else {
      console.error('Local video element not found');
    }

    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('room-screen').style.display = 'flex';

    socket.emit('join-room', roomId, userType, userName);
    updateMainVideoLabel(userType === 'teacher' ? '我 (老师)' : '等待老师加入...');
    
  } catch (err) {
    console.error('Error in join room flow:', err);
    if (err.name === 'NotAllowedError') {
      alert('权限被拒绝！请在浏览器设置中允许摄像头和麦克风权限后重试。\n\n提示：\n1. 点击浏览器地址栏左侧的锁图标\n2. 在权限设置中允许摄像头和麦克风\n3. 刷新页面重新尝试');
    } else if (err.name === 'NotFoundError') {
      alert('未找到可用的摄像头或麦克风设备。\n\n请检查设备是否正确连接。');
    } else if (err.name === 'NotSupportedError') {
      alert('当前浏览器不支持摄像头或麦克风访问。\n\n请使用Chrome、Firefox、Safari等现代浏览器。');
    } else {
      alert(`无法获取媒体设备: ${err.message}\n\n错误类型: ${err.name}`);
    }
  }
}

document.getElementById('joinBtn').addEventListener('click', handleJoinRoom);

document.getElementById('joinBtn').addEventListener('touchstart', (e) => {
  e.preventDefault();
});

socket.on('connect', () => {
  console.log('Socket connected');
  updateConnectionStatus(true);
});

socket.on('disconnect', () => {
  console.log('Socket disconnected');
  updateConnectionStatus(false);
});

socket.on('room-users', (data) => {
  console.log('Received room users:', data);
  if (data.teacher && data.teacher.id !== socket.id) {
    createPeerConnection(data.teacher.id, true, 'teacher');
    updateMainVideoLabel(data.teacher.name + ' (老师)');
  }
  data.students.forEach(student => {
    createPeerConnection(student.id, true, 'student');
  });
});

socket.on('user-joined', (user) => {
  console.log('User joined:', user);
  createPeerConnection(user.id, false, user.type);
  if (user.type === 'teacher') {
    updateMainVideoLabel(user.name + ' (老师)');
  }
});

socket.on('offer', async (data) => {
  console.log('Received offer from:', data.from);
  const pc = createPeerConnection(data.from, true, data.userType || 'student');
  await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
  const answer = await pc.createAnswer();
  await pc.setLocalDescription(answer);
  socket.emit('answer', {
    targetId: data.from,
    answer: answer
  });
});

socket.on('answer', async (data) => {
  console.log('Received answer from:', data.from);
  const pc = peerConnections.get(data.from);
  if (pc) {
    await pc.setRemoteDescription(new RTCSessionDescription(data.answer));
  }
});

socket.on('ice-candidate', async (data) => {
  const pc = peerConnections.get(data.from);
  if (pc && data.candidate) {
    try {
      await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
    } catch (err) {
      console.error('ICE candidate error:', err);
    }
  }
});

socket.on('user-left', (data) => {
  console.log('User left:', data);
  const pc = peerConnections.get(data.id);
  if (pc) {
    pc.close();
    peerConnections.delete(data.id);
  }

  const stream = remoteStreams.get(data.id);
  if (stream) {
    stream.getTracks().forEach(track => track.stop());
    remoteStreams.delete(data.id);
  }

  if (data.type === 'teacher') {
    document.getElementById('main-video').srcObject = null;
    updateMainVideoLabel('等待老师加入...');
  }
});

function createPeerConnection(targetId, isCaller, userType) {
  if (peerConnections.has(targetId)) {
    return peerConnections.get(targetId);
  }

  console.log('Creating peer connection with:', targetId);
  const pc = new RTCPeerConnection(iceServers);
  peerConnections.set(targetId, pc);

  if (localStream) {
    localStream.getTracks().forEach(track => {
      pc.addTrack(track, localStream);
    });
  }

  pc.onicecandidate = (event) => {
    if (event.candidate) {
      socket.emit('ice-candidate', {
        targetId: targetId,
        candidate: event.candidate
      });
    }
  };

  pc.ontrack = (event) => {
    const [stream] = event.streams;
    if (stream) {
      console.log('Received remote stream from:', targetId);
      remoteStreams.set(targetId, stream);

      if (userType === 'teacher' || currentUserType !== 'teacher') {
        const mainVideo = document.getElementById('main-video');
        if (mainVideo) {
          mainVideo.srcObject = stream;
          console.log('Main video updated with remote stream');
        }
        if (userType === 'teacher') {
          updateMainVideoLabel('老师');
        }
      }
    }
  };

  pc.onconnectionstatechange = () => {
    console.log(`Connection state with ${targetId}:`, pc.connectionState);
  };

  pc.oniceconnectionstatechange = () => {
    console.log(`ICE connection state with ${targetId}:`, pc.iceConnectionState);
  };

  if (isCaller) {
    pc.onnegotiationneeded = async () => {
      try {
        const offer = await pc.createOffer({
          offerToReceiveAudio: true,
          offerToReceiveVideo: true
        });
        await pc.setLocalDescription(offer);
        socket.emit('offer', {
          targetId: targetId,
          offer: offer,
          userType: currentUserType
        });
      } catch (err) {
        console.error('Negotiation error:', err);
      }
    };
  }

  return pc;
}

document.getElementById('toggleAudio').addEventListener('click', () => {
  if (!localStream) return;

  audioEnabled = !audioEnabled;
  localStream.getAudioTracks().forEach(track => {
    track.enabled = audioEnabled;
  });

  const btn = document.getElementById('toggleAudio');
  const icon = btn.querySelector('.btn-icon');
  const text = btn.querySelector('.btn-text');

  icon.textContent = audioEnabled ? '🎤' : '🔇';
  text.textContent = audioEnabled ? '静音' : '取消';
});

document.getElementById('toggleVideo').addEventListener('click', () => {
  if (!localStream) return;

  videoEnabled = !videoEnabled;
  localStream.getVideoTracks().forEach(track => {
    track.enabled = videoEnabled;
  });

  const btn = document.getElementById('toggleVideo');
  const icon = btn.querySelector('.btn-icon');
  const text = btn.querySelector('.btn-text');

  icon.textContent = videoEnabled ? '📹' : '📷';
  text.textContent = videoEnabled ? '关闭' : '打开';
});

document.getElementById('shareScreen').addEventListener('click', async () => {
  if (isMobile) {
    alert('移动设备不支持屏幕共享功能');
    return;
  }

  try {
    screenStream = await navigator.mediaDevices.getDisplayMedia({
      video: {
        cursor: 'always'
      },
      audio: false
    });

    document.getElementById('screen-video').srcObject = screenStream;
    document.getElementById('screen-video-container').style.display = 'block';

    peerConnections.forEach(pc => {
      screenStream.getTracks().forEach(track => {
        pc.addTrack(track, screenStream);
      });
    });

    document.getElementById('shareScreen').style.display = 'none';
    document.getElementById('stopShareScreen').style.display = 'flex';

    screenStream.getVideoTracks()[0].onended = () => {
      stopScreenShare();
    };
  } catch (err) {
    console.error('屏幕共享失败:', err);
    if (err.name !== 'AbortError') {
      alert('无法获取屏幕共享权限');
    }
  }
});

document.getElementById('stopShareScreen').addEventListener('click', stopScreenShare);

function stopScreenShare() {
  if (screenStream) {
    screenStream.getTracks().forEach(track => track.stop());
    screenStream = null;
  }
  document.getElementById('screen-video-container').style.display = 'none';
  document.getElementById('shareScreen').style.display = 'flex';
  document.getElementById('stopShareScreen').style.display = 'none';
}

document.getElementById('leaveRoom').addEventListener('click', () => {
  if (localStream) {
    localStream.getTracks().forEach(track => track.stop());
    localStream = null;
  }
  if (screenStream) {
    screenStream.getTracks().forEach(track => track.stop());
    screenStream = null;
  }
  peerConnections.forEach(pc => pc.close());
  peerConnections.clear();
  remoteStreams.clear();
  socket.disconnect();
  location.reload();
});

function sendDanmaku() {
  const input = document.getElementById('danmaku-input');
  const color = document.getElementById('danmaku-color').value;
  const text = input.value.trim();

  if (text && currentRoomId) {
    socket.emit('danmaku', {
      roomId: currentRoomId,
      text: text,
      color: color
    });

    showDanmaku(text, currentUserName, color);
    addChatMessage(currentUserName, text);

    input.value = '';
  }
}

document.getElementById('send-danmaku').addEventListener('click', sendDanmaku);

document.getElementById('danmaku-input').addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    sendDanmaku();
  }
});

document.getElementById('danmaku-input').addEventListener('touchstart', (e) => {
  e.stopPropagation();
});

socket.on('danmaku', (data) => {
  if (data.name !== currentUserName) {
    showDanmaku(data.text, data.name, data.color);
  }
  addChatMessage(data.name, data.text);
});

function showDanmaku(text, name, color) {
  const container = document.getElementById('danmaku-container');
  if (!container) return;

  const danmaku = document.createElement('div');
  danmaku.className = 'danmaku-item';
  danmaku.textContent = `${name}: ${text}`;
  danmaku.style.color = color || '#ffffff';

  const containerHeight = container.offsetHeight;
  const topPos = Math.random() * (containerHeight - 40);
  danmaku.style.top = `${topPos}px`;

  container.appendChild(danmaku);

  setTimeout(() => {
    if (danmaku.parentNode) {
      danmaku.remove();
    }
  }, 8000);
}

function addChatMessage(name, text) {
  const messages = document.getElementById('chat-messages');
  if (!messages) return;

  const message = document.createElement('div');
  message.className = 'chat-message';
  message.innerHTML = `<span class="name">${escapeHtml(name)}</span>: ${escapeHtml(text)}`;
  messages.appendChild(message);
  messages.scrollTop = messages.scrollHeight;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

if ('ontouchstart' in window) {
  document.body.classList.add('touch-device');
}

console.log('App loaded, ready for user interaction');
