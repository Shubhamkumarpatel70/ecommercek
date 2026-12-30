import 'dotenv/config';
import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { configureCloudinary } from './config/cloudinary.js';
import { validateRuntimeEnv } from './config/env.js';
import { startPriceSyncJob, stopPriceSyncJob } from './jobs/priceSyncJob.js';

const PORT = Number(process.env.PORT) || 5000;

const startServer = async () => {
  try {
    validateRuntimeEnv();
    await connectDB();

    const cloudinaryReady = configureCloudinary();
    if (!cloudinaryReady) {
      console.warn('[MEDIA] Cloudinary credentials are not set yet. Uploads will be enabled once configured.');
    }

    const app = createApp();
    const server = app.listen(PORT, () => {
      console.log(`[SERVER] Listening on http://localhost:${PORT} (${process.env.NODE_ENV || 'development'})`);
      startPriceSyncJob();
    });

    const shutdown = async (signal) => {
      console.log(`\n[SERVER] ${signal} received. Shutting down gracefully...`);
      stopPriceSyncJob();
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
      setTimeout(() => process.exit(1), 10000).unref();
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));

    process.on('unhandledRejection', (reason) => {
      console.error('[FATAL] Unhandled promise rejection:', reason);
    });

    process.on('uncaughtException', (err) => {
      console.error('[FATAL] Uncaught exception:', err);
      shutdown('uncaughtException');
    });
  } catch (err) {
    console.error('[SERVER] Failed to start:', err.message);
    process.exit(1);
  }
};

startServer();
