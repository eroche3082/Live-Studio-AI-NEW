import { apiRequest } from './queryClient';

/**
 * Generates text using Google Vertex AI
 * @param prompt The prompt to generate text from
 * @returns Generated text response
 */
export async function generateAIText(prompt: string): Promise<string> {
  try {
    const response = await apiRequest('POST', '/api/ai/generate-text', { prompt });
    const data = await response.json();
    return data.generatedText || '';
  } catch (error) {
    console.error('Error generating text:', error);
    throw new Error('Failed to generate text. Please try again later.');
  }
}

/**
 * Uploads a file already staged on the server (under tmp/uploads/<fileName>) to
 * the configured Google Cloud Storage bucket. The destination path is decided
 * server-side to scope it under the authenticated user.
 * @param fileName Basename of the staged file (no path separators).
 * @returns The public URL of the uploaded file
 */
export async function uploadToCloudStorage(fileName: string): Promise<string> {
  try {
    const response = await apiRequest('POST', '/api/storage/upload', { fileName });
    const data = await response.json();
    return data.publicUrl || '';
  } catch (error) {
    console.error('Error uploading to Google Cloud Storage:', error);
    throw new Error('Failed to upload file. Please try again later.');
  }
}

export default {
  generateAIText,
  uploadToCloudStorage
};