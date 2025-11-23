// IBM Watson Text-to-Speech Service
import { API_BASE_URL } from '../config/api';

interface TTSConfig {
  apiKey: string;
  serviceUrl: string;
}

class TextToSpeechService {
  private config: TTSConfig;
  private isPlaying: boolean = false;
  private currentAudio: HTMLAudioElement | null = null;

  constructor() {
    this.config = {
      apiKey: 'HvAOy1xEr9aK-JNAELlckM4E76qknEfS0yi3iBDoM5qY',
      serviceUrl: 'https://api.us-south.text-to-speech.watson.cloud.ibm.com/instances/11fe0ea0-287b-4a98-8c32-db5c440e87e0'
    };
  }

  async synthesizeText(text: string, voice: string = 'en-US_AllisonV3Voice'): Promise<void> {
    try {
      // Stop any currently playing audio
      this.stopSpeaking();

      console.log('🔊 Synthesizing text:', text.substring(0, 50) + '...');
      
      // Make request to our backend TTS endpoint
      const response = await fetch(`${API_BASE_URL}/text-to-speech`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: text,
          voice: voice
        })
      });

      if (!response.ok) {
        throw new Error(`Text-to-Speech failed: ${response.status} ${response.statusText}`);
      }

      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      
      this.currentAudio = new Audio(audioUrl);
      this.isPlaying = true;

      this.currentAudio.onended = () => {
        this.isPlaying = false;
        URL.revokeObjectURL(audioUrl);
      };

      this.currentAudio.onerror = () => {
        this.isPlaying = false;
        URL.revokeObjectURL(audioUrl);
      };

      await this.currentAudio.play();
      console.log('✅ Text-to-Speech playback started');

    } catch (error) {
      console.error('❌ Text-to-Speech error:', error);
      this.isPlaying = false;
      throw error;
    }
  }

  stopSpeaking(): void {
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.currentTime = 0;
      this.currentAudio = null;
    }
    this.isPlaying = false;
  }

  getIsPlaying(): boolean {
    return this.isPlaying;
  }

  // Speak form question
  async speakQuestion(question: { label: string; type: string; required: boolean; options?: string[] }): Promise<void> {
    let textToSpeak = question.label;
    
    if (question.required) {
      textToSpeak += '. This field is required.';
    }

    if (question.options && question.options.length > 0) {
      textToSpeak += ` Your options are: ${question.options.join(', ')}.`;
    }

    switch (question.type) {
      case 'text':
        textToSpeak += ' Please enter your text response.';
        break;
      case 'email':
        textToSpeak += ' Please enter your email address.';
        break;
      case 'number':
        textToSpeak += ' Please enter a number.';
        break;
      case 'date':
        textToSpeak += ' Please select a date.';
        break;
      case 'select':
      case 'radio':
        textToSpeak += ' Please select one option.';
        break;
      case 'checkbox':
        textToSpeak += ' You can select multiple options.';
        break;
      case 'textarea':
        textToSpeak += ' Please enter your detailed response.';
        break;
    }

    await this.synthesizeText(textToSpeak);
  }

  // Speak form title and description
  async speakFormIntro(title: string, description: string): Promise<void> {
    const introText = `Welcome to ${title}. ${description} Let's get started with the questions.`;
    await this.synthesizeText(introText);
  }

  // Available voices
  getAvailableVoices() {
    return [
      { id: 'en-US_AllisonV3Voice', name: 'Allison (US English)', language: 'en-US' },
      { id: 'en-US_LisaV3Voice', name: 'Lisa (US English)', language: 'en-US' },
      { id: 'en-US_MichaelV3Voice', name: 'Michael (US English)', language: 'en-US' },
      { id: 'en-GB_KateV3Voice', name: 'Kate (British English)', language: 'en-GB' },
      { id: 'en-AU_CraigVoice', name: 'Craig (Australian English)', language: 'en-AU' },
      { id: 'es-ES_EnriqueV3Voice', name: 'Enrique (Spanish)', language: 'es-ES' },
      { id: 'fr-FR_ReneeV3Voice', name: 'Renée (French)', language: 'fr-FR' },
      { id: 'de-DE_BirgitV3Voice', name: 'Birgit (German)', language: 'de-DE' },
      { id: 'it-IT_FrancescaV3Voice', name: 'Francesca (Italian)', language: 'it-IT' },
      { id: 'ja-JP_EmiV3Voice', name: 'Emi (Japanese)', language: 'ja-JP' }
    ];
  }
}

export const textToSpeechService = new TextToSpeechService();
export default textToSpeechService;
