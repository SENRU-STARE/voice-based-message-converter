/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect, ReactNode } from "react";
import { GoogleGenAI } from "@google/genai";
import { motion, AnimatePresence } from "motion/react";
import { 
  Mic, 
  Square, 
  Copy, 
  Check, 
  RefreshCw, 
  Sparkles, 
  MessageSquare, 
  Mail, 
  Linkedin, 
  Twitter,
  Trash2
} from "lucide-react";

// Initialize Gemini
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

type Vibe = "casual" | "professional" | "concise" | "creative" | "linkedin";

interface VibeOption {
  id: Vibe;
  label: string;
  icon: ReactNode;
  color: string;
}

const VIBE_OPTIONS: VibeOption[] = [
  { id: "casual", label: "Casual Text", icon: <MessageSquare className="w-4 h-4" />, color: "bg-blue-500" },
  { id: "professional", label: "Formal Email", icon: <Mail className="w-4 h-4" />, color: "bg-purple-500" },
  { id: "concise", label: "Concise", icon: <Twitter className="w-4 h-4" />, color: "bg-sky-500" },
  { id: "linkedin", label: "LinkedIn Post", icon: <Linkedin className="w-4 h-4" />, color: "bg-indigo-500" },
  { id: "creative", label: "Creative", icon: <Sparkles className="w-4 h-4" />, color: "bg-pink-500" },
];

export default function App() {
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [transcription, setTranscription] = useState("");
  const [convertedText, setConvertedText] = useState("");
  const [selectedVibe, setSelectedVibe] = useState<Vibe>("casual");
  const [isProcessing, setIsProcessing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        setAudioBlob(blob);
        processAudio(blob);
      };

      mediaRecorder.start();
      setIsRecording(true);
      setError(null);
    } catch (err) {
      console.error("Error accessing microphone:", err);
      setError("Microphone access denied. Please enable it in your browser settings.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
  };

  const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = (reader.result as string).split(",")[1];
        resolve(base64String);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  const processAudio = async (blob: Blob) => {
    setIsProcessing(true);
    setError(null);
    try {
      const base64Audio = await blobToBase64(blob);
      
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          {
            parts: [
              { inlineData: { data: base64Audio, mimeType: "audio/webm" } },
              { text: "Transcribe this audio accurately. If there is no speech, return an empty string." }
            ]
          }
        ]
      });

      const text = response.text || "";
      setTranscription(text);
      if (text) {
        convertVibe(text, selectedVibe);
      } else {
        setError("No speech detected. Try speaking more clearly.");
        setIsProcessing(false);
      }
    } catch (err) {
      console.error("Error processing audio:", err);
      setError("Failed to process audio. Please try again.");
      setIsProcessing(false);
    }
  };

  const convertVibe = async (text: string, vibe: Vibe) => {
    setIsProcessing(true);
    try {
      const vibePrompts: Record<Vibe, string> = {
        casual: "Rewrite this as a friendly, casual text message. Keep it natural and use emojis if appropriate.",
        professional: "Rewrite this as a professional, formal email. Use a polite tone and proper structure.",
        concise: "Summarize this into a very short, punchy message or tweet. Maximum 280 characters.",
        creative: "Rewrite this in a creative, storytelling, or poetic way. Make it engaging.",
        linkedin: "Rewrite this as a professional LinkedIn post. Include relevant hashtags and an engaging hook."
      };

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          {
            parts: [
              { text: `Original text: "${text}"\n\nTask: ${vibePrompts[vibe]}\n\nReturn only the rewritten text.` }
            ]
          }
        ]
      });

      setConvertedText(response.text || "");
    } catch (err) {
      console.error("Error converting vibe:", err);
      setError("Failed to convert message style.");
    } finally {
      setIsProcessing(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(convertedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const reset = () => {
    setAudioBlob(null);
    setTranscription("");
    setConvertedText("");
    setError(null);
  };

  return (
    <div className="min-h-screen flex flex-col items-center p-6 bg-[#050505] text-white overflow-hidden">
      {/* Background Glows */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] bg-blue-500/10 blur-[120px] rounded-full" />
        <div className="absolute top-[20%] -right-[10%] w-[30%] h-[30%] bg-purple-500/10 blur-[120px] rounded-full" />
      </div>

      <header className="w-full max-w-5xl flex items-center justify-between py-6 relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white rounded-2xl flex items-center justify-center shadow-xl shadow-white/5">
            <Mic className="w-5 h-5 text-black" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">VibeVoice</h1>
            <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-medium">Voice to Message</p>
          </div>
        </div>
        
        <div className="hidden sm:flex items-center gap-6">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-zinc-900/50 border border-zinc-800 rounded-full">
            <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
            <span className="text-[10px] text-zinc-400 uppercase tracking-wider font-mono">System Ready</span>
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center w-full max-w-2xl relative z-10">
        <div className="flex flex-col items-center gap-12">
          {/* Recording Interface */}
          <div className="relative">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={isRecording ? stopRecording : startRecording}
              className={`relative z-10 w-48 h-48 rounded-[3rem] flex flex-col items-center justify-center transition-all duration-700 ${
                isRecording 
                ? "bg-red-500 shadow-[0_0_80px_rgba(239,68,68,0.3)]" 
                : "bg-zinc-900 border border-zinc-800 shadow-2xl"
              }`}
            >
              {isRecording ? (
                <>
                  <Square className="w-12 h-12 fill-current mb-2" />
                  <span className="text-[10px] font-bold uppercase tracking-widest">Stop</span>
                </>
              ) : (
                <>
                  <Mic className="w-14 h-14 mb-2" />
                  <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Record</span>
                </>
              )}
              
              {isRecording && (
                <motion.div
                  animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.1, 0.3] }}
                  transition={{ repeat: Infinity, duration: 1.5 }}
                  className="absolute inset-0 rounded-[3rem] border-2 border-red-400"
                />
              )}
            </motion.button>

            {/* Vibe Selector - Floating around button */}
            <AnimatePresence>
              {!isRecording && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="absolute -bottom-20 left-1/2 -translate-x-1/2 flex gap-2 p-1.5 bg-zinc-900/80 backdrop-blur-xl border border-zinc-800 rounded-2xl whitespace-nowrap"
                >
                  {VIBE_OPTIONS.map((vibe) => (
                    <button
                      key={vibe.id}
                      onClick={() => {
                        setSelectedVibe(vibe.id);
                        if (transcription) convertVibe(transcription, vibe.id);
                      }}
                      className={`p-2.5 rounded-xl transition-all ${
                        selectedVibe === vibe.id
                        ? `${vibe.color} text-white shadow-lg`
                        : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800"
                      }`}
                      title={vibe.label}
                    >
                      {vibe.icon}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {isProcessing && !convertedText && (
            <div className="flex flex-col items-center gap-3">
              <div className="flex gap-1">
                {[0, 1, 2].map(i => (
                  <motion.div
                    key={i}
                    animate={{ height: [8, 24, 8] }}
                    transition={{ repeat: Infinity, duration: 0.6, delay: i * 0.1 }}
                    className="w-1 bg-white rounded-full"
                  />
                ))}
              </div>
              <span className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Processing</span>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm text-center"
            >
              {error}
              <button onClick={reset} className="block mx-auto mt-2 underline opacity-70">Try again</button>
            </motion.div>
          )}
        </div>
      </main>

      {/* Bottom Result Tray */}
      <AnimatePresence>
        {(convertedText || transcription || isProcessing) && (
          <motion.footer
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed bottom-0 left-0 right-0 p-6 z-50"
          >
            <div className="max-w-4xl mx-auto">
              <div className="bg-[#111111] border border-zinc-800 rounded-[2.5rem] shadow-[0_-20px_50px_rgba(0,0,0,0.5)] overflow-hidden">
                <div className="flex items-center justify-between px-10 py-5 border-b border-zinc-800/50 bg-zinc-900/20">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center">
                      {VIBE_OPTIONS.find(v => v.id === selectedVibe)?.icon}
                    </div>
                    <span className="text-xs font-bold uppercase tracking-widest text-zinc-400">
                      {VIBE_OPTIONS.find(v => v.id === selectedVibe)?.label} Output
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={copyToClipboard}
                      className="flex items-center gap-2 px-4 py-2 bg-white text-black rounded-full text-xs font-bold hover:bg-zinc-200 transition-colors"
                    >
                      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? "Copied" : "Copy Message"}
                    </button>
                    <button 
                      onClick={reset}
                      className="p-2 text-zinc-500 hover:text-red-400 transition-colors"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <div className="p-10 grid grid-cols-1 md:grid-cols-3 gap-10">
                  <div className="md:col-span-2">
                    <p className="text-2xl font-light leading-relaxed text-zinc-100 selection:bg-white selection:text-black">
                      {convertedText || (isProcessing ? "Refining your message..." : "Transcription ready. Choose a vibe.")}
                    </p>
                  </div>
                  <div className="bg-black/30 rounded-3xl p-6 border border-zinc-800/50">
                    <span className="text-[9px] text-zinc-600 uppercase font-black tracking-widest block mb-3">Raw Input</span>
                    <p className="text-xs text-zinc-500 font-mono leading-relaxed line-clamp-6">
                      {transcription || "Listening..."}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </motion.footer>
        )}
      </AnimatePresence>
    </div>
  );
}
