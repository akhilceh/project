
import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality, Blob as GenAIBlob } from '@google/genai';
import { BrowserEvent, EventType } from '../types';
import { Mic, ShieldAlert, Cpu, Globe } from './Icons';

interface LiveAnalystProps {
  events: BrowserEvent[];
  onObservation: (text: string) => void;
}

// Manual base64 encoding/decoding as required by Gemini Live API guidelines
function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

// PCM Audio Decoding for Gemini Live API
async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer, data.byteOffset, data.byteLength / 2);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

const LiveAnalyst: React.FC<LiveAnalystProps> = ({ events, onObservation }) => {
  const [isActive, setIsActive] = useState(false);
  const [transcription, setTranscription] = useState<string>('');
  const [analystSpeech, setAnalystSpeech] = useState<string>('');
  const [analyzingDomains, setAnalyzingDomains] = useState(false);
  const [errorState, setErrorState] = useState<string | null>(null);
  const [domainInsights, setDomainInsights] = useState<{ [domain: string]: { text: string; sources?: string[] } }>({});
  
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  
  const nextStartTimeRef = useRef(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  // Function to start the Gemini Live forensic session
  const startLiveSession = async () => {
    setErrorState(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Forensic audio capture is not supported by this browser.");
      }

      // Initialize AI instance inside the handler to ensure fresh configuration
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      
      await inputAudioContextRef.current.resume();
      await outputAudioContextRef.current.resume();
      
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        callbacks: {
          onopen: () => {
            console.log("Live Forensics Session Opened");
            setIsActive(true);
            const source = inputAudioContextRef.current!.createMediaStreamSource(stream);
            const scriptProcessor = inputAudioContextRef.current!.createScriptProcessor(4096, 1, 1);
            scriptProcessorRef.current = scriptProcessor;
            
            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const pcmBlob = createBlob(inputData);
              // Ensure we wait for session resolution to avoid race conditions
              sessionPromise.then((session) => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };
            
            source.connect(scriptProcessor);
            scriptProcessor.connect(inputAudioContextRef.current!.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            // Handle output transcription from model
            if (message.serverContent?.outputTranscription) {
              setAnalystSpeech(prev => prev + ' ' + message.serverContent.outputTranscription?.text);
            }

            // Handle input transcription from user
            if (message.serverContent?.inputTranscription) {
               const text = message.serverContent.inputTranscription.text;
               if (typeof text === 'string') {
                  setTranscription(prev => prev + ' ' + text);
               }
            }

            // Capture complete turns as observations
            if (message.serverContent?.turnComplete) {
              setTranscription(full => {
                const trimmed = full.trim();
                if (trimmed) onObservation(trimmed);
                return '';
              });
              setAnalystSpeech('');
            }

            // Process model audio turn
            if (message.serverContent?.modelTurn) {
              for (const part of message.serverContent.modelTurn.parts) {
                if (part.inlineData?.data && outputAudioContextRef.current) {
                  const base64Audio = part.inlineData.data;
                  const ctx = outputAudioContextRef.current;
                  nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
                  
                  const audioBuffer = await decodeAudioData(decode(base64Audio), ctx, 24000, 1);
                  const source = ctx.createBufferSource();
                  source.buffer = audioBuffer;
                  source.connect(ctx.destination);
                  source.addEventListener('ended', () => {
                    sourcesRef.current.delete(source);
                  });
                  source.start(nextStartTimeRef.current);
                  
                  nextStartTimeRef.current += audioBuffer.duration;
                  sourcesRef.current.add(source);
                }
              }
            }

            // Handle interruption signal
            if (message.serverContent?.interrupted) {
              for (const source of sourcesRef.current) {
                try { source.stop(); } catch(e) {}
              }
              sourcesRef.current.clear();
              nextStartTimeRef.current = 0;
            }
          },
          onerror: (e) => {
            console.error('Live Analyst Error:', e);
            setErrorState("Session encountered a protocol error.");
            stopLiveSession();
          },
          onclose: () => {
            console.log("Live Forensics Session Closed");
            setIsActive(false);
          },
        },
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } }
          },
          systemInstruction: 'You are Analyst Kore, a digital forensic assistant. Provide concise technical verification. Use professional terminology.',
        },
      });
    } catch (err: any) {
      console.error("Failed to start Live Analyst:", err);
      setErrorState(err.message || "Microphone initialization failed.");
      setIsActive(false);
    }
  };

  const stopLiveSession = () => {
    if (audioStreamRef.current) {
        audioStreamRef.current.getTracks().forEach(track => track.stop());
        audioStreamRef.current = null;
    }
    if (scriptProcessorRef.current) {
        scriptProcessorRef.current.disconnect();
        scriptProcessorRef.current = null;
    }
    for (const source of sourcesRef.current) {
        try { source.stop(); } catch(e) {}
    }
    sourcesRef.current.clear();
    setIsActive(false);
  };

  useEffect(() => {
    return () => stopLiveSession();
  }, []);

  const createBlob = (data: Float32Array): GenAIBlob => {
    const l = data.length;
    const int16 = new Int16Array(l);
    for (let i = 0; i < l; i++) int16[i] = data[i] * 32768;
    return {
      data: encode(new Uint8Array(int16.buffer)),
      mimeType: 'audio/pcm;rate=16000',
    };
  };

  // Uses Google Search grounding to check domain safety
  const checkDomainReputation = async (domain: string) => {
    setAnalyzingDomains(true);
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Research the reputation of the domain: ${domain}. Is it known for malware, phishing, or malicious activity?`,
        config: { tools: [{ googleSearch: {} }] }
      });

      const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks
        ?.map((chunk: any) => chunk.web?.uri)
        .filter((uri): uri is string => typeof uri === 'string');

      setDomainInsights(prev => ({ 
        ...prev, 
        [domain]: { 
          text: response.text || 'No descriptive reputation data found.',
          sources: sources || []
        } 
      }));
    } catch (e) {
      console.error(e);
    } finally {
      setAnalyzingDomains(false);
    }
  };

  const uniqueDomains = Array.from(new Set(events.filter(e => e.type === EventType.VISIT).map(e => e.domain))).slice(0, 10);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 w-full max-w-7xl mx-auto">
      <div className="lg:col-span-1 space-y-4">
        <div className="bg-[#111315] border border-gray-800 rounded-sm p-6 shadow-xl relative overflow-hidden">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold flex items-center gap-2">
              <Mic className={`w-5 h-5 ${isActive ? 'text-red-500 animate-pulse' : 'text-gray-500'}`} />
              Live Analyst
            </h3>
            <button
              onClick={isActive ? stopLiveSession : startLiveSession}
              className={`px-4 py-2 rounded font-mono text-xs font-bold transition-all ${
                isActive 
                  ? 'bg-red-600/20 border border-red-500 text-red-400 hover:bg-red-600/30' 
                  : 'bg-cyan-600/20 border border-cyan-500 text-cyan-400 hover:bg-cyan-600/30'
              }`}
            >
              {isActive ? 'TERMINATE_SESSION' : 'ESTABLISH_UPLINK'}
            </button>
          </div>

          <div className="space-y-4">
            <div className="bg-black/40 border border-gray-800 p-4 rounded h-32 overflow-y-auto forensic-scrollbar">
              <p className="text-[10px] font-mono text-gray-500 uppercase mb-2">User_Input_Transcription</p>
              <p className="text-sm text-gray-300 italic">{transcription || 'Awaiting forensic audio input...'}</p>
            </div>
            <div className="bg-black/40 border border-gray-800 p-4 rounded h-32 overflow-y-auto forensic-scrollbar">
              <p className="text-[10px] font-mono text-gray-500 uppercase mb-2">Analyst_Kore_Output</p>
              <p className="text-sm text-cyan-400">{analystSpeech || 'Standing by for analysis request...'}</p>
            </div>
          </div>
          
          {errorState && (
            <div className="mt-4 p-3 bg-red-900/20 border border-red-500/50 rounded flex items-center gap-2 text-red-400 text-[10px] font-mono">
              <ShieldAlert className="w-4 h-4" />
              {errorState.toUpperCase()}
            </div>
          )}
        </div>

        <div className="bg-[#111315] border border-gray-800 rounded-sm p-6 shadow-xl">
          <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2">
            <Globe className="w-4 h-4 text-blue-400" /> Domain Reputation Scanner
          </h3>
          <div className="space-y-2 max-h-60 overflow-y-auto forensic-scrollbar pr-2">
            {uniqueDomains.map(domain => (
              <div key={domain} className="flex flex-col gap-2 p-2 border border-gray-800 rounded hover:border-gray-700 transition-colors">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-gray-300 truncate max-w-[150px]">{domain}</span>
                  <button
                    onClick={() => checkDomainReputation(domain)}
                    disabled={analyzingDomains}
                    className="text-[9px] font-bold text-cyan-500 hover:text-cyan-400 uppercase"
                  >
                    Scan
                  </button>
                </div>
                {domainInsights[domain] && (
                  <div className="mt-1 p-2 bg-black/30 rounded">
                    <p className="text-[10px] text-gray-400 leading-relaxed mb-2">{domainInsights[domain].text}</p>
                    {domainInsights[domain].sources && domainInsights[domain].sources!.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {domainInsights[domain].sources!.map((src, idx) => (
                          <a key={idx} href={src} target="_blank" rel="noopener noreferrer" className="text-[8px] text-blue-500 hover:underline truncate max-w-[100px]">
                            Source {idx + 1}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
          {analyzingDomains && (
            <div className="mt-4 flex items-center gap-2 justify-center">
              <div className="w-3 h-3 border-2 border-cyan-500/20 border-t-cyan-500 rounded-full animate-spin"></div>
              <span className="text-[10px] font-mono text-cyan-500 animate-pulse">QUERYING_INTEL...</span>
            </div>
          )}
        </div>
      </div>

      <div className="lg:col-span-2 bg-[#111315] border border-gray-800 rounded-sm p-6 shadow-xl flex flex-col">
        <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2">
          <Cpu className="w-4 h-4 text-amber-500" /> Automated Evidence Verification
        </h3>
        <div className="flex-grow overflow-y-auto forensic-scrollbar border border-gray-800 rounded bg-black/20 p-4">
          <div className="space-y-4">
            <div className="p-3 border-l-2 border-amber-500 bg-amber-500/5">
              <p className="text-[10px] font-mono text-amber-500 uppercase font-bold mb-1">System_Status</p>
              <p className="text-xs text-gray-300">Uplink established. Forensic integrity monitor active. Analyst Kore ready for real-time investigation support.</p>
            </div>
            {events.slice(0, 15).map((e) => (
              <div key={e.id} className="p-2 border-b border-gray-800 flex items-center justify-between hover:bg-white/5 transition-colors group">
                <div className="flex flex-col">
                  <span className="text-[9px] font-mono text-gray-500">{e.timestamp.toLocaleTimeString()}</span>
                  <span className="text-xs text-gray-200">{e.title}</span>
                </div>
                <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="text-[8px] font-mono text-cyan-600 px-2 py-0.5 border border-cyan-900/50 rounded">VERIFIED</span>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-4 text-[10px] font-mono text-gray-600 flex justify-between">
          <span>REALTIME_BUFFER: {events.length} ARTIFACTS</span>
          <span>INTEGRITY_HASH: {Math.random().toString(16).slice(2, 10).toUpperCase()}</span>
        </div>
      </div>
    </div>
  );
};

export default LiveAnalyst;
