
const mongoose = require('mongoose');
const env = require('./env');

let connectionPromise = null;

async function connectDatabase() {
  mongoose.set('strictQuery', true);

  // Reuse an existing connection in a warm serverless instance.
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  // Avoid opening multiple simultaneous connections.
  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(env.mongoUri, {
        serverSelectionTimeoutMS: 10000,
      })
      .then(() => {
        const { host, name } = mongoose.connection;
        console.log(`MongoDB connected: ${host}/${name}`);
        return mongoose;
      })
      .catch((err) => {
        connectionPromise = null;
        throw err;
      });
  }

  return connectionPromise;
}

mongoose.connection.on('error', (err) => {
  console.error('MongoDB connection error:', err.message);
});

mongoose.connection.on('disconnected', () => {
  connectionPromise = null;
});
module.exports = { connectDatabase };
