/**
 * PreSales Doc Maker — Server Entry Point
 * Loads environment, initializes knowledge base, starts Express server.
 */
require('dotenv').config();

const app = require('./src/app');
const knowledgeBaseService = require('./src/services/knowledge-base.service');
const logger = require('./src/utils/logger');
const { PORT } = require('./src/config/env');

async function bootstrap() {
  try {
    // Load PDF knowledge base into memory at startup
    logger.info('Loading knowledge base PDFs...');
    await knowledgeBaseService.loadAll();
    logger.info(`Knowledge base ready — ${knowledgeBaseService.getDocumentCount()} document(s) loaded`);

    app.listen(PORT, () => {
      logger.info(`Server running on http://localhost:${PORT}`);
      logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    logger.error('Fatal: Failed to start server', error);
    process.exit(1);
  }
}

bootstrap();
