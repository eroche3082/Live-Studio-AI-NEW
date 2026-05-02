import { VertexAI } from '@google-cloud/vertexai';
import { Storage } from '@google-cloud/storage';
import * as path from 'path';
import * as fs from 'fs';
import * as os from 'os';
import { log } from '../vite';

let vertexAi: VertexAI | null = null;
let storage: Storage | null = null;

function resolveCredentialsPath(): string | null {
  if (process.env.GOOGLE_CREDENTIALS_JSON) {
    const tmp = path.join(os.tmpdir(), 'google-credentials.json');
    try {
      fs.writeFileSync(tmp, process.env.GOOGLE_CREDENTIALS_JSON, { mode: 0o600 });
      return tmp;
    } catch (e) {
      log(`Failed to write credentials from env: ${e}`, 'google-cloud');
    }
  }
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS && fs.existsSync(process.env.GOOGLE_APPLICATION_CREDENTIALS)) {
    return process.env.GOOGLE_APPLICATION_CREDENTIALS;
  }
  const local = path.resolve(process.cwd(), 'google-credentials.json');
  if (fs.existsSync(local)) return local;
  return null;
}

try {
  const credentialsPath = resolveCredentialsPath();
  if (credentialsPath) {
    const projectId = process.env.GOOGLE_CLOUD_PROJECT || 'erudite-creek-431302-q3';
    const location = process.env.GOOGLE_CLOUD_LOCATION || 'us-central1';
    vertexAi = new VertexAI({ project: projectId, location, googleAuthOptions: { keyFilename: credentialsPath } });
    storage = new Storage({ keyFilename: credentialsPath });
    log(`Google Cloud services initialized (project=${projectId})`, 'google-cloud');
  } else {
    log('Google Cloud credentials not configured (set GOOGLE_CREDENTIALS_JSON or GOOGLE_APPLICATION_CREDENTIALS)', 'google-cloud');
  }
} catch (error) {
  log(`Error initializing Google Cloud services: ${error}`, 'google-cloud');
}

/**
 * Generates text using Google's Gemini model
 * @param prompt Text prompt for generation
 * @returns Generated text
 */
export async function generateText(prompt: string): Promise<string> {
  try {
    if (!vertexAi) {
      throw new Error('Vertex AI not initialized');
    }
    
    const model = 'gemini-1.0-pro';
    const generativeModel = vertexAi.preview.getGenerativeModel({ model });
    
    const request = {
      contents: [
        {
          role: 'user',
          parts: [{ text: prompt }]
        }
      ],
      generationConfig: {
        temperature: 0.8,
        topP: 0.95,
        topK: 40,
        maxOutputTokens: 1024,
      }
    };
    
    const response = await generativeModel.generateContent(request);
    const textResponse = response.response.candidates[0].content.parts[0].text;
    return textResponse || '';
  } catch (error) {
    log(`Error generating text: ${error}`, 'google-cloud');
    throw error;
  }
}

/**
 * Uploads a file to Google Cloud Storage
 * @param bucketName Bucket name
 * @param filePath Local file path
 * @param destination Destination path in the bucket
 * @returns Public URL of the uploaded file
 */
export async function uploadFile(bucketName: string, filePath: string, destination: string): Promise<string> {
  try {
    if (!storage) {
      throw new Error('Google Cloud Storage not initialized');
    }
    
    const bucket = storage.bucket(bucketName);
    const [file] = await bucket.upload(filePath, {
      destination,
      metadata: {
        cacheControl: 'public, max-age=31536000',
      },
    });
    
    await file.makePublic();
    
    const publicUrl = `https://storage.googleapis.com/${bucketName}/${destination}`;
    return publicUrl;
  } catch (error) {
    log(`Error uploading file: ${error}`, 'google-cloud');
    throw error;
  }
}

export default {
  generateText,
  uploadFile,
  isInitialized: !!vertexAi && !!storage
};