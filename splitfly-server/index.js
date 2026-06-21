const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// In-memory state for rooms
// Room structure: { id, participants: [{id, name, avatar, status}], proposals: [{id, flightNumber, airline, price, departure, arrival, votes: []}], activityFeed: [], timerInterval }
const rooms = {};

// Default mock proposals to give users something to vote on immediately if they don't propose their own
const DEFAULT_PROPOSALS = [
  { id: 'p1', flightNumber: 'AW-102', airline: 'AstraWings', price: 450, departure: '10:00 AM', arrival: '12:30 PM', votes: [], flightId: 1, originCity: 'Bogotá', originCode: 'BOG', originCountry: 'Colombia', destinationCity: 'New York', destinationCode: 'JFK', destinationCountry: 'Estados Unidos' },
  { id: 'p2', flightNumber: 'AW-405', airline: 'AstraWings', price: 380, departure: '02:15 PM', arrival: '04:45 PM', votes: [], flightId: 2, originCity: 'Bogotá', originCode: 'BOG', originCountry: 'Colombia', destinationCity: 'Miami', destinationCode: 'MIA', destinationCountry: 'Estados Unidos' },
];

function addActivity(roomId, msg) {
  if (rooms[roomId]) {
    rooms[roomId].activityFeed = [msg, ...rooms[roomId].activityFeed].slice(0, 10);
    io.to(roomId).emit('update_activity', rooms[roomId].activityFeed);
  }
}

function broadcastRoomState(roomId) {
  if (rooms[roomId]) {
    io.to(roomId).emit('room_state', {
      participants: rooms[roomId].participants,
      proposals: rooms[roomId].proposals,
      activityFeed: rooms[roomId].activityFeed,
      chatMessages: rooms[roomId].chatMessages || [],
      timeLeft: rooms[roomId].timeLeft
    });
  }
}

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join_room', ({ roomId, user }) => {
    socket.join(roomId);
    socket.roomId = roomId;
    socket.userId = user.id;

    if (!rooms[roomId]) {
      // Create new room
      rooms[roomId] = {
        id: roomId,
        participants: [],
        proposals: [], // Async populated below
        activityFeed: [`Room ${roomId} created.`],
        chatMessages: [],
        timeLeft: 24 * 60 * 60, // 24 hours
        timerInterval: null
      };

      // Fetch real flights from backend DB microservice to seed the room proposals
      fetch('https://apiflight.runasp.net/api/v1/flights?page=1&limit=10')
        .then(res => res.json())
        .then(data => {
          let flightsList = [];
          if (Array.isArray(data)) {
            flightsList = data;
          } else if (data && typeof data === 'object') {
            flightsList = data.data || data.result || [];
          }

          if (Array.isArray(flightsList) && flightsList.length > 0) {
            rooms[roomId].proposals = flightsList.slice(0, 3).map((f, idx) => ({
              id: `p_${f.id || idx}`,
              flightNumber: f.flightNumber || `AW-${100 + idx}`,
              airline: 'AstraWings',
              price: f.priceEconomy || 250,
              departure: f.departureTime ? new Date(f.departureTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '10:00 AM',
              arrival: f.arrivalTime ? new Date(f.arrivalTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '12:30 PM',
              votes: [],
              flightId: f.id,
              originCity: f.origin?.city || 'Bogotá',
              originCode: f.origin?.iataCode || 'BOG',
              originCountry: f.origin?.country || 'Colombia',
              destinationCity: f.destination?.city || 'New York',
              destinationCode: f.destination?.iataCode || 'JFK',
              destinationCountry: f.destination?.country || 'Estados Unidos'
            }));
          } else {
            rooms[roomId].proposals = JSON.parse(JSON.stringify(DEFAULT_PROPOSALS));
          }
          broadcastRoomState(roomId);
        })
        .catch(err => {
          console.error("Error fetching real flights for room seeding:", err);
          rooms[roomId].proposals = JSON.parse(JSON.stringify(DEFAULT_PROPOSALS));
          broadcastRoomState(roomId);
        });

      // Start timer
      rooms[roomId].timerInterval = setInterval(() => {
        if (rooms[roomId]) {
          rooms[roomId].timeLeft -= 1;
          if (rooms[roomId].timeLeft <= 0) {
            clearInterval(rooms[roomId].timerInterval);
          }
        }
      }, 1000);
    }

    // Add or update participant
    const existingP = rooms[roomId].participants.find(p => p.id === user.id);
    if (!existingP) {
      rooms[roomId].participants.push({ ...user, status: 'online' });
      addActivity(roomId, `${user.name} joined the room`);
    } else {
      existingP.status = 'online';
    }

    broadcastRoomState(roomId);
  });

  socket.on('vote', ({ roomId, userId, proposalId }) => {
    if (!rooms[roomId]) return;
    
    rooms[roomId].proposals = rooms[roomId].proposals.map(p => {
      if (p.id === proposalId) {
        const hasVoted = p.votes.includes(userId);
        return {
          ...p,
          votes: hasVoted ? p.votes.filter(id => id !== userId) : [...p.votes, userId]
        };
      }
      return p;
    });

    const user = rooms[roomId].participants.find(p => p.id === userId);
    if (user) {
      addActivity(roomId, `${user.name} toggled vote on a flight`);
    }

    broadcastRoomState(roomId);
  });

  socket.on('propose_flight', ({ roomId, userId, flight }) => {
    if (!rooms[roomId]) return;

    const newProposal = {
      ...flight,
      id: Math.random().toString(36).substring(2, 9),
      votes: [userId]
    };
    rooms[roomId].proposals.push(newProposal);

    const user = rooms[roomId].participants.find(p => p.id === userId);
    if (user) {
      addActivity(roomId, `${user.name} proposed flight ${flight.flightNumber}`);
    }

    broadcastRoomState(roomId);
  });

  socket.on('pay_share', ({ roomId, userId }) => {
    if (!rooms[roomId]) return;

    rooms[roomId].participants = rooms[roomId].participants.map(p => 
      p.id === userId ? { ...p, status: 'paid' } : p
    );

    const user = rooms[roomId].participants.find(p => p.id === userId);
    if (user) {
      addActivity(roomId, `¡${user.name} ha pagado su parte!`);
    }

    broadcastRoomState(roomId);
  });

  socket.on('simulate_group_payments', ({ roomId }) => {
    if (!rooms[roomId]) return;

    let delay = 1000;
    rooms[roomId].participants.forEach(p => {
      if (p.status !== 'paid') {
        setTimeout(() => {
          if (!rooms[roomId]) return;
          rooms[roomId].participants = rooms[roomId].participants.map(part => 
            part.id === p.id ? { ...part, status: 'paid' } : part
          );
          addActivity(roomId, `¡${p.name} ha pagado su parte!`);
          broadcastRoomState(roomId);
        }, delay);
        delay += 1500;
      }
    });
  });

  socket.on('send_chat_message', ({ roomId, userId, message }) => {
    if (!rooms[roomId]) return;
    const user = rooms[roomId].participants.find(p => p.id === userId);
    if (!user) return;

    const chatMsg = {
      id: Math.random().toString(36).substring(2, 9),
      userId,
      userName: user.name,
      userAvatar: user.avatar,
      text: message,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    rooms[roomId].chatMessages = rooms[roomId].chatMessages || [];
    rooms[roomId].chatMessages.push(chatMsg);

    // Limit to last 50 messages
    if (rooms[roomId].chatMessages.length > 50) {
      rooms[roomId].chatMessages.shift();
    }

    io.to(roomId).emit('new_chat_message', chatMsg);
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    const { roomId, userId } = socket;
    if (roomId && rooms[roomId]) {
      const user = rooms[roomId].participants.find(p => p.id === userId);
      if (user) {
        user.status = 'offline';
        addActivity(roomId, `${user.name} went offline`);
        broadcastRoomState(roomId);
      }
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Split & Fly Server running on port ${PORT}`);
});
