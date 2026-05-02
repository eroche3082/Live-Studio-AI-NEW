import { useState, useEffect, useRef, useCallback } from 'react';

interface UseWebRTCOptions {
  streamUrl?: string;
  localStream?: MediaStream;
  onRemoteStream?: (stream: MediaStream) => void;
  onIceConnectionStateChange?: (state: RTCIceConnectionState) => void;
  onError?: (error: Error) => void;
}

export const useWebRTC = (options: UseWebRTCOptions = {}) => {
  const {
    streamUrl,
    localStream,
    onRemoteStream,
    onIceConnectionStateChange,
    onError
  } = options;

  const [isConnected, setIsConnected] = useState(false);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);

  // Initialize WebRTC peer connection
  const initPeerConnection = useCallback(() => {
    try {
      const configuration: RTCConfiguration = {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
        ]
      };

      peerConnectionRef.current = new RTCPeerConnection(configuration);

      // Add local stream tracks to the peer connection
      if (localStream) {
        localStream.getTracks().forEach(track => {
          peerConnectionRef.current?.addTrack(track, localStream);
        });
      }

      // Handle incoming remote streams
      peerConnectionRef.current.ontrack = (event) => {
        const stream = event.streams[0];
        setRemoteStream(stream);
        
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = stream;
        }
        
        if (onRemoteStream) {
          onRemoteStream(stream);
        }
      };

      // Handle ICE connection state changes
      peerConnectionRef.current.oniceconnectionstatechange = () => {
        if (peerConnectionRef.current) {
          const state = peerConnectionRef.current.iceConnectionState;
          console.log('ICE connection state:', state);
          
          setIsConnected(state === 'connected' || state === 'completed');
          
          if (onIceConnectionStateChange) {
            onIceConnectionStateChange(state);
          }
        }
      };

      // Handle ICE candidate events
      peerConnectionRef.current.onicecandidate = (event) => {
        if (event.candidate) {
          // In a real application, you would send this candidate to the signaling server
          console.log('New ICE candidate:', event.candidate);
        }
      };

      return peerConnectionRef.current;
    } catch (error) {
      console.error('Error initializing peer connection:', error);
      if (onError && error instanceof Error) {
        onError(error);
      }
      return null;
    }
  }, [localStream, onRemoteStream, onIceConnectionStateChange, onError]);

  // Remote stream playback in this app is delivered via Mux HLS (see StreamPreview),
  // not browser-to-browser WebRTC, so there is no signaling server here.
  // This hook only exposes the local-preview half of WebRTC (camera/microphone).
  // `connectToStream` is intentionally a no-op until a signaling layer is added.
  const connectToStream = useCallback(async () => {
    if (!streamUrl) return;
    console.warn(
      '[useWebRTC] connectToStream called but no signaling server is configured. ' +
        'Use the Mux HLS player for remote playback.'
    );
  }, [streamUrl]);

  // Initialize streaming preview (get local camera/microphone)
  const startLocalPreview = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: true, 
        audio: true 
      });
      
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
      
      return stream;
    } catch (error) {
      console.error('Error accessing media devices:', error);
      if (onError && error instanceof Error) {
        onError(error);
      }
      return null;
    }
  }, [onError]);

  // Clean up resources on unmount
  const cleanup = useCallback(() => {
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }
    
    if (localStream) {
      localStream.getTracks().forEach(track => track.stop());
    }
    
    setIsConnected(false);
    setRemoteStream(null);
  }, [localStream]);

  // Cleanup peer connection / local tracks on unmount.
  useEffect(() => {
    return cleanup;
  }, [cleanup]);

  return {
    isConnected,
    remoteStream,
    localVideoRef,
    remoteVideoRef,
    startLocalPreview,
    connectToStream,
    disconnect: cleanup
  };
};
