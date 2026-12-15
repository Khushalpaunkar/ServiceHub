require('dotenv').config();

const createApp = require('./src/app');
const connectDB = require('./src/config/db');

const PORT = process.env.PORT || 5000;

async function start() {
  await connectDB();
  const app = createApp();

  app.listen(PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`ServiceHub running at http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Failed to start ServiceHub:', err.message);
  // eslint-disable-next-line no-console
  console.error('Check that .env contains a valid MONGODB_URI and SESSION_SECRET.');
  process.exit(1);
});
