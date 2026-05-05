const clients = new Map();

export function setupWebSocket(wss) {
  wss.on('connection', (ws) => {
    const clientId = Date.now().toString(36) + Math.random().toString(36).substr(2);
    clients.set(clientId, ws);

    ws.send(JSON.stringify({
      type: 'connected',
      clientId,
      timestamp: new Date().toISOString()
    }));

    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message);
        handleMessage(clientId, data);
      } catch (err) {
        console.error('WebSocket message error:', err);
      }
    });

    ws.on('close', () => {
      clients.delete(clientId);
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
      clients.delete(clientId);
    });
  });

  console.log('WebSocket server initialized');
}

function handleMessage(clientId, data) {
  switch (data.type) {
    case 'ping':
      const client = clients.get(clientId);
      if (client && client.readyState === 1) {
        client.send(JSON.stringify({ type: 'pong', timestamp: new Date().toISOString() }));
      }
      break;
    default:
      console.log('Received:', data.type);
  }
}

export function broadcast(type, payload, excludeClientId = null) {
  const message = JSON.stringify({ type, payload, timestamp: new Date().toISOString() });

  clients.forEach((client, id) => {
    if (id !== excludeClientId && client.readyState === 1) {
      client.send(message);
    }
  });
}

export function sendToClient(clientId, type, payload) {
  const client = clients.get(clientId);
  if (client && client.readyState === 1) {
    client.send(JSON.stringify({ type, payload, timestamp: new Date().toISOString() }));
  }
}

export function getConnectedClients() {
  return clients.size;
}