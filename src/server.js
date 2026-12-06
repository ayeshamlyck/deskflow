require('dotenv').config();
const app = require('./app');
const connectMongo = require('./config/db');

const port = process.env.PORT || 3000;

async function start() {
  try {
    await connectMongo();
    app.listen(port, () => {
      console.log(`DeskFlow API listening on port ${port}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

start();