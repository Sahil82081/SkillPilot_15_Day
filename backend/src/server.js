import app from './app.js';
import { config } from './config.js';
import { connectDB } from './db.js';

async function start() {
  try {
    await connectDB(config.mongoUri);
    console.log(`Connected to MongoDB at ${config.mongoUri}`);
    app.listen(config.port, () => {
      console.log(`SkillPilot Day 13 API running at http://localhost:${config.port}`);
      console.log(`Demo login user: ${config.staticUser.username}`);
    });
  } catch (err) {
    console.error('[server] Failed to start server:', err);
    process.exit(1);
  }
}

start();
