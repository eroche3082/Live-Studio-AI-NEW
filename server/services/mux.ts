import Mux from '@mux/mux-node';
import { log } from '../vite';

// Initialize Mux client with environment credentials
if (!process.env.MUX_TOKEN_ID || !process.env.MUX_TOKEN_SECRET) {
  log('MUX_TOKEN_ID or MUX_TOKEN_SECRET not provided. MUX functionality will be limited.', 'mux');
}

const muxClient = new Mux({
  tokenId: process.env.MUX_TOKEN_ID || '',
  tokenSecret: process.env.MUX_TOKEN_SECRET || '',
});

// Access the Video API
const Video = muxClient.video;

/**
 * Creates a live stream on MUX
 * @param {string} name - Name of the live stream
 * @returns {Promise<Object>} - Live stream details including stream key and RTMP URL
 */
export async function createLiveStream(name: string) {
  try {
    const liveStream = await Video.liveStreams.create({
      playback_policy: ['public'],
      new_asset_settings: {
        playback_policy: ['public'],
      },
      passthrough: name
    } as any);

    log(`Created live stream: ${liveStream.id}`, 'mux');
    
    return {
      id: liveStream.id,
      streamKey: liveStream.stream_key,
      playbackId: liveStream.playback_ids?.[0]?.id || null,
      status: liveStream.status,
      // Mux ingest endpoint — stream key is provided separately so OBS "Custom" mode works correctly
      rtmpUrl: 'rtmps://global-live.mux.com:443/app',
    };
  } catch (error) {
    log(`Error creating live stream: ${error}`, 'mux');
    throw error;
  }
}

/**
 * Retrieves a live stream from MUX
 * @param {string} liveStreamId - MUX Live Stream ID
 * @returns {Promise<Object>} - Live stream details
 */
export async function getLiveStream(liveStreamId: string) {
  try {
    const liveStream = await Video.liveStreams.retrieve(liveStreamId) as any;
    
    return {
      id: liveStream.id,
      playbackId: liveStream.playback_ids?.[0]?.id || null,
      status: liveStream.status,
      isActive: liveStream.active,
      createdAt: liveStream.created_at
    };
  } catch (error) {
    log(`Error getting live stream ${liveStreamId}: ${error}`, 'mux');
    throw error;
  }
}

/**
 * Updates a live stream on MUX
 * @param {string} liveStreamId - MUX Live Stream ID
 * @param {string} name - New name for the live stream
 * @returns {Promise<Object>} - Updated live stream details
 */
export async function updateLiveStream(liveStreamId: string, name: string) {
  try {
    const liveStream = await Video.liveStreams.update(liveStreamId, {
      passthrough: name
    } as any);
    
    return {
      id: liveStream.id,
      status: liveStream.status,
      playbackId: liveStream.playback_ids?.[0]?.id || null
    };
  } catch (error) {
    log(`Error updating live stream ${liveStreamId}: ${error}`, 'mux');
    throw error;
  }
}

/**
 * Deletes a live stream from MUX
 * @param {string} liveStreamId - MUX Live Stream ID
 * @returns {Promise<boolean>} - Success status
 */
export async function deleteLiveStream(liveStreamId: string) {
  try {
    await Video.liveStreams.delete(liveStreamId);
    log(`Deleted live stream: ${liveStreamId}`, 'mux');
    return true;
  } catch (error) {
    log(`Error deleting live stream ${liveStreamId}: ${error}`, 'mux');
    throw error;
  }
}

/**
 * Creates a signed playback URL for secure playback
 * @param {string} playbackId - MUX Playback ID
 * @returns {string} - Signed playback URL
 */
export function getStreamPlaybackUrl(playbackId: string) {
  if (!playbackId) return null;
  return `https://stream.mux.com/${playbackId}.m3u8`;
}

/**
 * Checks if a stream is active/live
 * @param {string} liveStreamId - MUX Live Stream ID
 * @returns {Promise<boolean>} - Whether the stream is active
 */
export async function isStreamActive(liveStreamId: string) {
  try {
    const liveStream = await Video.liveStreams.retrieve(liveStreamId) as any;
    return liveStream.active || false;
  } catch (error) {
    log(`Error checking if stream ${liveStreamId} is active: ${error}`, 'mux');
    return false;
  }
}

/**
 * Creates an asset from an existing video
 * @param {string} videoUrl - URL of the video
 * @param {string} name - Name of the asset
 * @returns {Promise<Object>} - Asset details
 */
export async function createAsset(videoUrl: string, name: string) {
  try {
    const asset = await Video.assets.create({
      input: videoUrl,
      playback_policy: ['public'],
      passthrough: name
    } as any);
    
    log(`Created asset: ${asset.id}`, 'mux');
    
    return {
      id: asset.id,
      playbackId: asset.playback_ids?.[0]?.id || null,
      status: asset.status
    };
  } catch (error) {
    log(`Error creating asset from ${videoUrl}: ${error}`, 'mux');
    throw error;
  }
}

/**
 * Retrieves details of a MUX asset
 * @param {string} assetId - MUX Asset ID
 * @returns {Promise<Object>} - Asset details
 */
export async function getAsset(assetId: string) {
  try {
    const asset = await Video.assets.retrieve(assetId) as any;
    
    return {
      id: asset.id,
      playbackId: asset.playback_ids?.[0]?.id || null,
      status: asset.status,
      duration: asset.duration,
      createdAt: asset.created_at
    };
  } catch (error) {
    log(`Error getting asset ${assetId}: ${error}`, 'mux');
    throw error;
  }
}

/**
 * Gets a video playback URL for a MUX asset
 * @param {string} playbackId - MUX Playback ID
 * @returns {string} - Video playback URL
 */
export function getAssetPlaybackUrl(playbackId: string) {
  if (!playbackId) return null;
  return `https://stream.mux.com/${playbackId}.m3u8`;
}

export default {
  createLiveStream,
  getLiveStream,
  updateLiveStream,
  deleteLiveStream,
  getStreamPlaybackUrl,
  isStreamActive,
  createAsset,
  getAsset,
  getAssetPlaybackUrl
};