"use client";
import { useState, useEffect, useRef } from "react";
import { AlertTriangle, BellRing, Check, ShieldAlert, User, Heart, MapPin, Clock } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export default function EmergencyAlertBanner({ emergencyData, onAcknowledge }) {
  const audioCtxRef = useRef(null);

  const emergencyId = emergencyData?.id || null;

  useEffect(() => {
    if (!emergencyId) return;

    // Play Web Audio siren sound for Caretaker Alert
    let interval;
    try {
      if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
        audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") {
        ctx.resume();
      }

      const playBeep = () => {
        if (!ctx || ctx.state === "closed") return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(960, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(480, ctx.currentTime + 0.2);

        gain.gain.setValueAtTime(0.6, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start();
        osc.stop(ctx.currentTime + 0.4);
      };

      playBeep();
      interval = setInterval(playBeep, 800);
    } catch (e) {
      console.error("Audio synth error:", e);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [emergencyId]);

  useEffect(() => {
    return () => {
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  if (!emergencyData) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-in fade-in duration-500">
      {/* Heavy Blur Backdrop */}
      <div className="absolute inset-0 bg-red-950/80 backdrop-blur-3xl animate-pulse"></div>
      
      {/* Radar Ping Effect */}
      <div className="absolute inset-0 flex items-center justify-center overflow-hidden pointer-events-none">
        <div className="w-[80vw] h-[80vw] max-w-4xl max-h-4xl border border-red-500/20 rounded-full animate-[ping_3s_ease-in-out_infinite] opacity-50"></div>
        <div className="absolute w-[60vw] h-[60vw] max-w-2xl max-h-2xl border border-red-500/40 rounded-full animate-[ping_3s_ease-in-out_infinite_500ms] opacity-50"></div>
        <div className="absolute w-[40vw] h-[40vw] max-w-lg max-h-lg border border-red-500/60 rounded-full animate-[ping_3s_ease-in-out_infinite_1000ms] opacity-50"></div>
      </div>

      <div className="relative w-full max-w-2xl bg-black/60 border border-red-500/50 rounded-[2rem] p-8 md:p-12 shadow-[0_0_150px_rgba(239,68,68,0.6)] flex flex-col items-center text-center text-white transform transition-all scale-100 animate-in zoom-in-95 duration-500">
        
        {/* Warning Icon */}
        <div className="relative mb-6">
          <div className="absolute inset-0 bg-red-600 rounded-full blur-2xl opacity-80 animate-pulse"></div>
          <div className="relative w-24 h-24 bg-gradient-to-b from-red-500 to-red-700 rounded-full border-4 border-red-900 shadow-2xl flex items-center justify-center animate-bounce">
            <AlertTriangle className="w-12 h-12 text-white" />
          </div>
        </div>

        <span className="px-4 py-1.5 rounded-full text-sm font-black uppercase tracking-[0.2em] bg-red-500/20 text-red-400 border border-red-500/50 mb-6 shadow-[0_0_20px_rgba(239,68,68,0.3)]">
          Critical SOS Alert
        </span>

        <h2 className="text-4xl md:text-5xl font-black tracking-tight text-white mb-4" style={{ fontFamily: "'Instrument Serif', serif" }}>
          {emergencyData.patientName || "Aarav Sharma"} <br/>
          <span className="text-red-400 text-3xl">Room 304 (Bed B)</span>
        </h2>
        
        <p className="text-xl text-red-200 mb-8 font-medium">
          {emergencyData.phrase || "Patient triggered Emergency SOS button 4 times!"}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full mb-10 text-left">
          <div className="bg-red-950/50 border border-red-500/30 p-4 rounded-xl flex items-center gap-4">
            <div className="p-2 bg-red-900/50 rounded-lg">
              <Heart className="w-6 h-6 text-red-400 animate-ping" />
            </div>
            <div>
              <p className="text-xs text-red-300 font-bold uppercase tracking-wider">Vitals Warning</p>
              <p className="text-sm font-medium">Heart Rate: 104 BPM</p>
            </div>
          </div>
          <div className="bg-red-950/50 border border-red-500/30 p-4 rounded-xl flex items-center gap-4">
             <div className="p-2 bg-red-900/50 rounded-lg">
              <Clock className="w-6 h-6 text-red-400" />
            </div>
            <div>
              <p className="text-xs text-red-300 font-bold uppercase tracking-wider">Time Elapsed</p>
              <p className="text-sm font-medium">
                {emergencyData.timestamp && emergencyData.timestamp > 1000000000000
                  ? formatDistanceToNow(emergencyData.timestamp, { addSuffix: true })
                  : "0s ago (Live Hardware)"}
              </p>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <button
          onClick={onAcknowledge}
          className="w-full py-5 rounded-2xl bg-gradient-to-r from-red-600 to-red-800 hover:from-red-500 hover:to-red-700 text-white font-extrabold text-lg tracking-wide shadow-[0_10px_40px_rgba(239,68,68,0.6)] transition-all active:scale-95 flex items-center justify-center gap-3 border border-red-400/30"
        >
          <Check className="w-6 h-6" />
          <span>ACKNOWLEDGE EMERGENCY</span>
        </button>

      </div>
    </div>
  );
}
