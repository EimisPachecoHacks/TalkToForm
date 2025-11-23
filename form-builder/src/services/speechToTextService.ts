// Speech-to-Text Service for IBM Watson STT
export interface STTResult {
  success: boolean;
  transcript?: string;
  confidence?: number;
  error?: string;
}

export interface STTOptions {
  model?: string;
  language?: string;
}

class SpeechToTextService {
  private mediaRecorder: MediaRecorder | null = null;
  private audioChunks: Blob[] = [];
  private isRecording = false;
  private stream: MediaStream | null = null;

  // Available Watson STT models
  private models = {
    'en-US': 'en-US_BroadbandModel',
    'en-GB': 'en-GB_BroadbandModel',
    'en-AU': 'en-AU_BroadbandModel',
    'es-ES': 'es-ES_BroadbandModel',
    'fr-FR': 'fr-FR_BroadbandModel',
    'de-DE': 'de-DE_BroadbandModel',
    'it-IT': 'it-IT_BroadbandModel',
    'ja-JP': 'ja-JP_BroadbandModel',
    'pt-BR': 'pt-BR_BroadbandModel'
  };

  async startRecording(options: STTOptions = {}): Promise<boolean> {
    try {
      console.log('🎤 Starting speech recording...');
      
      // Check browser support
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        console.error('❌ Browser does not support audio recording');
        return false;
      }

      // Request microphone access with optimized settings for IBM Watson STT
      this.stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          sampleRate: 44100, // High quality but compatible sample rate
          sampleSize: 16,     // Standard 16-bit audio
          channelCount: 1,    // Mono audio
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          // Standard settings for compatibility
          suppressLocalAudioPlayback: false,
          latency: 0
        } 
      });

      // Clear previous chunks
      this.audioChunks = [];

      // Create MediaRecorder with optimized settings for IBM Watson STT
      // Try WAV first, fallback to WebM if not supported
      let options_recorder: MediaRecorderOptions;
      
      if (MediaRecorder.isTypeSupported('audio/wav')) {
        options_recorder = {
          mimeType: 'audio/wav',
          audioBitsPerSecond: 128000 // High quality wav
        };
      } else if (MediaRecorder.isTypeSupported('audio/webm;codecs=pcm')) {
        options_recorder = {
          mimeType: 'audio/webm;codecs=pcm',
          audioBitsPerSecond: 128000 // High quality pcm
        };
      } else if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
        options_recorder = {
          mimeType: 'audio/webm;codecs=opus',
          audioBitsPerSecond: 64000 // Good quality opus
        };
      } else {
        // Fallback with good quality
        options_recorder = {
          mimeType: 'audio/webm',
          audioBitsPerSecond: 64000 // Good quality fallback
        };
      }
      
      console.log('🎵 Using audio format:', options_recorder.mimeType);

      this.mediaRecorder = new MediaRecorder(this.stream, options_recorder);

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.audioChunks.push(event.data);
          console.log(`📊 Audio chunk received: ${event.data.size} bytes`);
        }
      };

      // Collect data in smaller chunks for better capture
      this.mediaRecorder.start(100); // Collect data every 100ms instead of waiting until stop
      this.isRecording = true;

      console.log('✅ Recording started successfully');
      return true;

    } catch (error) {
      console.error('❌ Error starting recording:', error);
      return false;
    }
  }

  async stopRecording(options: STTOptions = {}): Promise<STTResult> {
    return new Promise((resolve) => {
      if (!this.mediaRecorder || !this.isRecording) {
        resolve({ success: false, error: 'No active recording' });
        return;
      }

      console.log('⏹️ Stopping recording...');

      this.mediaRecorder.onstop = async () => {
        this.isRecording = false;

        // Stop all tracks to release microphone
        if (this.stream) {
          this.stream.getTracks().forEach(track => track.stop());
          this.stream = null;
        }

        // Create audio blob
        const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
        console.log('📤 Audio blob created, size:', audioBlob.size, 'bytes');

        if (audioBlob.size === 0) {
          resolve({ success: false, error: 'No audio data recorded' });
          return;
        }

        // Send to backend for transcription
        try {
          const result = await this.transcribeAudio(audioBlob, options);
          resolve(result);
        } catch (error) {
          console.error('❌ Transcription error:', error);
          resolve({ success: false, error: 'Transcription failed' });
        }
      };

      this.mediaRecorder.stop();
    });
  }

  private async transcribeAudio(audioBlob: Blob, options: STTOptions = {}): Promise<STTResult> {
    try {
      console.log('🔄 Sending audio for transcription...');

      const formData = new FormData();
      formData.append('audio', audioBlob, 'recording.webm');
      
      // Use selected model or default to US English
      const model = options.model || this.models[options.language || 'en-US'] || 'en-US_BroadbandModel';
      formData.append('model', model);

      const response = await fetch('http://localhost:8000/api/speech-to-text', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      if (result.success) {
        console.log('✅ Transcription successful:', result.transcript);
        return {
          success: true,
          transcript: result.transcript,
          confidence: result.confidence
        };
      } else {
        console.error('❌ Transcription failed:', result.error);
        return {
          success: false,
          error: result.error || 'Transcription failed'
        };
      }

    } catch (error) {
      console.error('❌ Network error during transcription:', error);
      return {
        success: false,
        error: 'Network error'
      };
    }
  }

  isCurrentlyRecording(): boolean {
    return this.isRecording;
  }

  getSupportedLanguages(): string[] {
    return Object.keys(this.models);
  }

  // Check if browser supports recording
  static isSupported(): boolean {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  }
}

export const speechToTextService = new SpeechToTextService();