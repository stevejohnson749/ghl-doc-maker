/**
 * Transcription Service
 * Converts audio/video files to text using Groq Whisper API.
 * Extracts audio from video files using ffmpeg before transcription.
 */
const fs = require('fs');
const path = require('path');
const Groq = require('groq-sdk');
const ffmpegPath = require('ffmpeg-static');
const { execSync } = require('child_process');
const { GROQ_API_KEY, GROQ_WHISPER_MODEL } = require('../config/env');
const logger = require('../utils/logger');
const { generateId } = require('../utils/helpers');

class TranscriptionService {
  constructor() {
    this.client = new Groq({ apiKey: GROQ_API_KEY });
    this.model = GROQ_WHISPER_MODEL || 'whisper-large-v3-turbo';
  }

  /**
   * Transcribe an audio file using Groq Whisper
   * @param {string} filePath — absolute path to audio file
   * @returns {Promise<string>} transcription text
   */
  async transcribeAudio(filePath) {
    logger.info(`Transcribing audio: ${path.basename(filePath)}`);

    const transcription = await this.client.audio.transcriptions.create({
      file: fs.createReadStream(filePath),
      model: this.model,
      response_format: 'text',
      language: 'en',
    });

    logger.info(`Transcription complete: ${transcription.length} characters`);
    return transcription;
  }

  /**
   * Extract audio track from a video file, then transcribe
   * @param {string} videoPath — absolute path to video file
   * @returns {Promise<string>} transcription text
   */
  async transcribeVideo(videoPath) {
    logger.info(`Extracting audio from video: ${path.basename(videoPath)}`);

    const audioPath = path.join(
      path.dirname(videoPath),
      `${generateId()}_extracted.mp3`
    );

    try {
      // Extract audio using ffmpeg-static
      execSync(
        `"${ffmpegPath}" -i "${videoPath}" -vn -acodec libmp3lame -ar 16000 -ac 1 -q:a 4 "${audioPath}" -y`,
        { stdio: 'pipe', timeout: 120000 }
      );

      logger.info('Audio extracted, transcribing...');
      const transcription = await this.transcribeAudio(audioPath);

      return transcription;
    } finally {
      // Clean up extracted audio
      if (fs.existsSync(audioPath)) {
        fs.unlinkSync(audioPath);
      }
    }
  }

  /**
   * Read plain text file contents
   * @param {string} filePath — absolute path to text file
   * @returns {string} file contents
   */
  readTextFile(filePath) {
    return fs.readFileSync(filePath, 'utf-8');
  }
}

module.exports = new TranscriptionService();
