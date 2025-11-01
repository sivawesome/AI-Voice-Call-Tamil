
import React, { useState, useRef, useCallback, useEffect } from 'react';
import { GoogleGenAI, LiveSession, LiveServerMessage, Modality } from "@google/genai";
import { CallStatus, Transcript } from './types';
import { decode, decodeAudioData, createBlob } from './services/audioUtils';
import { PhoneIcon, MicOnIcon, MicOffIcon } from './components/icons';

const App: React.FC = () => {
    const [callStatus, setCallStatus] = useState<CallStatus>(CallStatus.IDLE);
    const [transcripts, setTranscripts] = useState<Transcript[]>([]);
    const [isMuted, setIsMuted] = useState<boolean>(false);
    const [isAiSpeaking, setIsAiSpeaking] = useState<boolean>(false);

    const sessionRef = useRef<LiveSession | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const inputAudioContextRef = useRef<AudioContext | null>(null);
    const outputAudioContextRef = useRef<AudioContext | null>(null);
    const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
    const inputSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);

    const nextStartTimeRef = useRef<number>(0);
    const audioSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

    const currentInputTranscriptionRef = useRef('');
    const currentOutputTranscriptionRef = useRef('');

    const cleanup = useCallback(() => {
        console.log("Cleaning up resources...");
        if (sessionRef.current) {
            sessionRef.current.close();
            sessionRef.current = null;
        }
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
        if (scriptProcessorRef.current) {
            scriptProcessorRef.current.disconnect();
            scriptProcessorRef.current = null;
        }
        if (inputSourceRef.current) {
            inputSourceRef.current.disconnect();
            inputSourceRef.current = null;
        }
        if (inputAudioContextRef.current && inputAudioContextRef.current.state !== 'closed') {
            inputAudioContextRef.current.close();
            inputAudioContextRef.current = null;
        }
        if (outputAudioContextRef.current && outputAudioContextRef.current.state !== 'closed') {
            outputAudioContextRef.current.close();
            outputAudioContextRef.current = null;
        }
        audioSourcesRef.current.forEach(source => source.stop());
        audioSourcesRef.current.clear();
        nextStartTimeRef.current = 0;
        setIsAiSpeaking(false);
    }, []);

    const startCall = useCallback(async () => {
        setCallStatus(CallStatus.CONNECTING);
        setTranscripts([]);
        currentInputTranscriptionRef.current = '';
        currentOutputTranscriptionRef.current = '';

        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
            
            // @ts-ignore
            const WebkitAudioContext = window.webkitAudioContext;
            outputAudioContextRef.current = new (window.AudioContext || WebkitAudioContext)({ sampleRate: 24000 });
            
            const sessionPromise = ai.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-09-2025',
                callbacks: {
                    onopen: async () => {
                        console.log('Session opened.');
                        setCallStatus(CallStatus.ACTIVE);
                        streamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
                        // @ts-ignore
                        inputAudioContextRef.current = new (window.AudioContext || WebkitAudioContext)({ sampleRate: 16000 });
                        inputSourceRef.current = inputAudioContextRef.current.createMediaStreamSource(streamRef.current);
                        scriptProcessorRef.current = inputAudioContextRef.current.createScriptProcessor(4096, 1, 1);
                        
                        scriptProcessorRef.current.onaudioprocess = (audioProcessingEvent) => {
                            if (isMuted) return;
                            const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                            const pcmBlob = createBlob(inputData);
                            sessionPromise.then((session) => {
                                session.sendRealtimeInput({ media: pcmBlob });
                            });
                        };
                        
                        inputSourceRef.current.connect(scriptProcessorRef.current);
                        scriptProcessorRef.current.connect(inputAudioContextRef.current.destination);
                    },
                    onmessage: async (message: LiveServerMessage) => {
                        if (message.serverContent?.outputTranscription) {
                            const text = message.serverContent.outputTranscription.text;
                             currentOutputTranscriptionRef.current += text;
                        } else if (message.serverContent?.inputTranscription) {
                            const text = message.serverContent.inputTranscription.text;
                            currentInputTranscriptionRef.current += text;
                        }

                        if (message.serverContent?.turnComplete) {
                            const fullInput = currentInputTranscriptionRef.current.trim();
                            const fullOutput = currentOutputTranscriptionRef.current.trim();
                            
                            setTranscripts(prev => {
                                const newTranscripts = [...prev];
                                if (fullInput) {
                                    newTranscripts.push({ id: `user-${Date.now()}`, sender: 'USER', text: fullInput });
                                }
                                if (fullOutput) {
                                     newTranscripts.push({ id: `ai-${Date.now()}`, sender: 'AI', text: fullOutput });
                                }
                                return newTranscripts;
                            });
                           
                            currentInputTranscriptionRef.current = '';
                            currentOutputTranscriptionRef.current = '';
                        }
                        
                        const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
                        if (base64Audio && outputAudioContextRef.current) {
                            setIsAiSpeaking(true);
                            const audioCtx = outputAudioContextRef.current;
                            nextStartTimeRef.current = Math.max(nextStartTimeRef.current, audioCtx.currentTime);
                            const audioBuffer = await decodeAudioData(decode(base64Audio), audioCtx, 24000, 1);
                            const source = audioCtx.createBufferSource();
                            source.buffer = audioBuffer;
                            source.connect(audioCtx.destination);
                            
                            source.onended = () => {
                                audioSourcesRef.current.delete(source);
                                if (audioSourcesRef.current.size === 0) {
                                    setIsAiSpeaking(false);
                                }
                            };

                            source.start(nextStartTimeRef.current);
                            nextStartTimeRef.current += audioBuffer.duration;
                            audioSourcesRef.current.add(source);
                        }
                    },
                    onerror: (e: ErrorEvent) => {
                        console.error('Session error:', e);
                        setCallStatus(CallStatus.ERROR);
                        cleanup();
                    },
                    onclose: () => {
                        console.log('Session closed.');
                        cleanup();
                    },
                },
                config: {
                    responseModalities: [Modality.AUDIO],
                    inputAudioTranscription: {},
                    outputAudioTranscription: {},
                    speechConfig: {
                        voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
                    },
                    systemInstruction: "You are a friendly assistant. You must conduct the entire conversation in the Tamil language. Start the conversation by asking 'வணக்கம், நான் ஜெமினி. நான் உங்களுக்கு எப்படி உதவ முடியும்?'",
                },
            });
            sessionRef.current = await sessionPromise;

        } catch (error) {
            console.error("Failed to start call:", error);
            setCallStatus(CallStatus.ERROR);
            cleanup();
        }
    }, [cleanup, isMuted]);

    const endCall = useCallback(() => {
        setCallStatus(CallStatus.ENDED);
        cleanup();
    }, [cleanup]);
    
    useEffect(() => {
        return () => {
            cleanup();
        };
    }, [cleanup]);

    const renderStatus = () => {
        switch (callStatus) {
            case CallStatus.CONNECTING:
                return "Connecting...";
            case CallStatus.ACTIVE:
                return "Call Active";
            case CallStatus.ENDED:
                return "Call Ended";
            case CallStatus.ERROR:
                return "Connection Error";
            default:
                return "AI Voice Call (Tamil)";
        }
    };
    
    return (
        <div className="flex flex-col h-screen bg-slate-900 text-white font-sans">
            <header className="p-4 text-center border-b border-slate-700">
                <h1 className="text-2xl font-bold text-cyan-400">{renderStatus()}</h1>
            </header>

            <main className="flex-grow flex flex-col items-center justify-center p-4 overflow-hidden">
                <div className="w-full max-w-2xl h-full flex flex-col">
                    <div className="flex-grow bg-slate-800 rounded-lg p-4 mb-4 overflow-y-auto space-y-4">
                        {transcripts.length === 0 && callStatus !== CallStatus.IDLE && (
                             <div className="flex justify-center items-center h-full text-slate-400">
                                <p>Waiting for conversation to start...</p>
                            </div>
                        )}
                        {transcripts.map((t) => (
                            <div key={t.id} className={`flex ${t.sender === 'USER' ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-xs md:max-w-md lg:max-w-lg px-4 py-2 rounded-2xl ${t.sender === 'USER' ? 'bg-blue-600 rounded-br-none' : 'bg-slate-600 rounded-bl-none'}`}>
                                    <p className="text-base">{t.text}</p>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="flex-shrink-0 flex flex-col items-center">
                        <div className="relative w-32 h-32 mb-6">
                            <div className={`absolute inset-0 rounded-full bg-cyan-500 ${isAiSpeaking ? 'animate-ping' : ''}`}></div>
                            <div className="relative w-32 h-32 rounded-full bg-slate-700 border-4 border-slate-600 flex items-center justify-center">
                                <PhoneIcon className="w-16 h-16 text-cyan-400" />
                            </div>
                        </div>

                        <div className="flex space-x-4">
                            {callStatus === CallStatus.IDLE || callStatus === CallStatus.ENDED || callStatus === CallStatus.ERROR ? (
                                <button
                                    onClick={startCall}
                                    className="px-8 py-4 bg-green-600 rounded-full text-lg font-semibold hover:bg-green-500 transition-colors focus:outline-none focus:ring-2 focus:ring-green-400 focus:ring-opacity-75 flex items-center space-x-2"
                                >
                                    <PhoneIcon className="w-6 h-6" />
                                    <span>Start Call</span>
                                </button>
                            ) : (
                                <>
                                    <button
                                        onClick={() => setIsMuted(!isMuted)}
                                        className={`p-4 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-opacity-75 ${isMuted ? 'bg-slate-600 text-white focus:ring-slate-500' : 'bg-cyan-500 text-white focus:ring-cyan-400'}`}
                                    >
                                        {isMuted ? <MicOffIcon className="w-6 h-6" /> : <MicOnIcon className="w-6 h-6" />}
                                    </button>
                                    <button
                                        onClick={endCall}
                                        className="px-8 py-4 bg-red-600 rounded-full text-lg font-semibold hover:bg-red-500 transition-colors focus:outline-none focus:ring-2 focus:ring-red-400 focus:ring-opacity-75 flex items-center space-x-2"
                                    >
                                        <PhoneIcon className="w-6 h-6" />
                                        <span>End Call</span>
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default App;
