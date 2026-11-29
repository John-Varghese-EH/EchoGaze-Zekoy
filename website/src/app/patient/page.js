"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Mic,
  MicOff,
  Volume2,
  AlertTriangle,
  ArrowLeft,
  RefreshCw,
  Zap,
  CheckCircle2,
  Activity,
  Heart,
  Grid,
  ChevronRight,
  ShieldAlert,
  Sparkles,
  Droplets,
  Utensils,
  Pill,
  Bandage,
  Stethoscope,
  Moon,
  BedDouble,
  Bath,
  Thermometer,
  Lightbulb,
  BellRing,
  Users,
  Smile,
  Frown,
  ThumbsUp,
  ThumbsDown,
  VolumeX,
  Music,
  Tv,
  Eye,
  Layers,
  ChevronLeft,
  Brain,
  Wind,
  ShieldCheck,
  PhoneCall,
  RotateCcw,
  Sparkle,
  ArrowDown,
  ArrowUp,
  MousePointerClick,
  Settings
} from "lucide-react";
import { ref, push, set, onValue, query, limitToLast } from "firebase/database";
import { database } from "@/lib/firebase";
import { useAuth } from "@/hooks/useAuth";
import { PATIENT_GRID_COLUMNS as SCROLLABLE_COLUMNS } from "@/lib/patient-grid";
import ThemeToggle from "@/components/ThemeToggle";
import SettingsModal from "@/components/SettingsModal";
import Toast from "@/components/Toast";

export default function PatientPage() {
  const { user } = useAuth();
  const router = useRouter();

  // Navigation State Machine: "COLUMN_SCAN" | "ITEM_ZOOM"
  const [uiState, setUiState] = useState("COLUMN_SCAN");
  const [colIndex, setColIndex] = useState(0); // 0..3
  const [itemIndex, setItemIndex] = useState(0); // 0..N

  // 1-Button Auto-Scan Progress & Configurable Speed
  const [scanProgress, setScanProgress] = useState(0);
  const [scanIntervalMs, setScanIntervalMs] = useState(2500);

  // Settings & Pairing
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [deviceCode, setDeviceCode] = useState("ECHO-A4F2");
  const [voiceReadoutEnabled, setVoiceReadoutEnabled] = useState(true);

  // Voice Recognition State
  const [isListening, setIsListening] = useState(false);
  const [lastSpeechCmd, setLastSpeechCmd] = useState("");
  const recognitionRef = useRef(null);

  // Emergency State
  const [isEmergencyActive, setIsEmergencyActive] = useState(false);
  const [toast, setToast] = useState(null);
  const clickTimestampsRef = useRef([]);
  const audioCtxRef = useRef(null);
  const activeItemRef = useRef(null);
  const buttonPressStartRef = useRef(null);

  // Speech Output (TTS)
  const speakText = useCallback((text) => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.1;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  }, []);

  // Speak Highlighted Column or Item on Selection / Cycling Change
  useEffect(() => {
    if (isEmergencyActive || !voiceReadoutEnabled || isSettingsOpen) return;

    if (uiState === "COLUMN_SCAN") {
      const colTitle = SCROLLABLE_COLUMNS[colIndex].speakTitle;
      speakText(colTitle);
    } else {
      const itemLabel = SCROLLABLE_COLUMNS[colIndex].items[itemIndex].label.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '');
      speakText(itemLabel);
    }
  }, [colIndex, itemIndex, uiState, isEmergencyActive, voiceReadoutEnabled, isSettingsOpen, speakText]);

  // Auto-scroll active item into view
  useEffect(() => {
    if (activeItemRef.current) {
      activeItemRef.current.scrollIntoView({
        behavior: "smooth",
        block: "nearest"
      });
    }
  }, [colIndex, itemIndex, uiState]);

  // Web Audio Click Sound
  const playClickSound = useCallback(() => {
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(640, ctx.currentTime);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } catch (e) {}
  }, []);

  // Web Audio Alarm Siren
  const triggerBuzzer = useCallback(() => {
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") ctx.resume();

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.3);

      gain.gain.setValueAtTime(0.8, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.8);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.8);
    } catch (e) {
      console.error("Audio buzzer error", e);
    }
  }, []);

  // Firebase Event Dispatch
  const sendCommandToFirebase = useCallback(
    async (itemData, isEmergency = false) => {
      const payload = {
        event: isEmergency ? "emergency_sos" : (itemData.id || "grid_selection"),
        device_id: deviceCode || "ECHO-A4F2",
        timestamp: Date.now(),
        phrase: itemData.phrase || "Emergency Triggered",
        label: itemData.label || "Emergency",
        category: itemData.category || SCROLLABLE_COLUMNS[colIndex]?.category || "General",
        emoji: itemData.emoji || (isEmergency ? "🚨" : "💬"),
        column: colIndex + 1,
        row: itemIndex + 1,
        patientId: user?.uid || "DEMO-PATIENT-304",
        patientName: user?.displayName || "Aarav Sharma (Bed 4)",
        deviceCode: deviceCode,
        status: isEmergency ? "EMERGENCY" : "COMPLETED"
      };

      if (database && user) {
        try {
          const commandsRef = ref(database, `users/${user.uid}/commands`);
          const newCmdRef = push(commandsRef);
          await set(newCmdRef, payload);

          if (isEmergency) {
            const emergencyRef = ref(database, `users/${user.uid}/emergencies`);
            await set(push(emergencyRef), payload);
          } else {
            setToast({
              type: "success",
              message: `Sent to Caregiver: "${payload.phrase}"`,
            });
          }
        } catch (err) {
          console.error("Firebase dispatch error:", err);
          setToast({
            type: "error",
            message: "Failed to sync selection to caregiver dashboard.",
          });
        }
      } else if (!isEmergency) {
        setToast({
          type: "info",
          message: `Selected (Local Mode): "${payload.phrase}"`,
        });
      }
    },
    [user, colIndex, itemIndex, deviceCode]
  );

  // Trigger Emergency SOS
  const triggerEmergency = useCallback(() => {
    setIsEmergencyActive(true);
    triggerBuzzer();
    speakText("EMERGENCY ALERT ACTIVATED. CARETAKER HAS BEEN NOTIFIED.");
    sendCommandToFirebase(
      {
        label: "EMERGENCY SOS",
        phrase: "URGENT EMERGENCY ALERT: Patient pressed emergency button 4 times!",
        category: "Emergency"
      },
      true
    );
  }, [triggerBuzzer, speakText, sendCommandToFirebase]);

  // Handle 4-Click Emergency Detector (ESP32 / Switch rapid press)
  const registerClick = useCallback(() => {
    const now = Date.now();
    clickTimestampsRef.current.push(now);
    clickTimestampsRef.current = clickTimestampsRef.current.filter(
      (t) => now - t <= 3000
    );

    if (clickTimestampsRef.current.length >= 4) {
      clickTimestampsRef.current = [];
      triggerEmergency();
    }
  }, [triggerEmergency]);

  // 1-BUTTON MAIN INPUT CONTROL: Pressing the 1 button performs SELECT / ZOOM
  const handleSingleButtonPress = useCallback(() => {
    if (isSettingsOpen) return;
    playClickSound();
    setScanProgress(0);

    if (uiState === "COLUMN_SCAN") {
      setUiState("ITEM_ZOOM");
      setItemIndex(0);
    } else {
      const selectedItem = SCROLLABLE_COLUMNS[colIndex].items[itemIndex];

      if (selectedItem.id === "emergency") {
        triggerEmergency();
      } else {
        speakText(selectedItem.phrase);
        sendCommandToFirebase(selectedItem, false);
      }

      setUiState("COLUMN_SCAN");
    }
  }, [uiState, colIndex, itemIndex, isSettingsOpen, speakText, playClickSound, triggerEmergency, sendCommandToFirebase]);

  // Long-Hold (>1s) of 1-Button = BACK / UNZOOM
  const handleSingleButtonLongHold = useCallback(() => {
    if (isSettingsOpen) return;
    playClickSound();
    if (uiState === "ITEM_ZOOM") {
      setUiState("COLUMN_SCAN");
    }
  }, [uiState, isSettingsOpen, playClickSound]);

  // TOUCH BYPASS CONTROL: Directly selecting an item on screen
  const handleTouchBypassItem = useCallback(
    (cIdx, rIdx) => {
      playClickSound();
      setColIndex(cIdx);
      setItemIndex(rIdx);
      const selectedItem = SCROLLABLE_COLUMNS[cIdx].items[rIdx];

      if (selectedItem.id === "emergency") {
        triggerEmergency();
      } else {
        speakText(selectedItem.phrase);
        sendCommandToFirebase(selectedItem, false);
      }

      setUiState("COLUMN_SCAN");
    },
    [speakText, playClickSound, triggerEmergency, sendCommandToFirebase]
  );

  // TOUCH BYPASS CONTROL: Directly zooming into a column
  const handleTouchBypassColumn = useCallback(
    (cIdx) => {
      playClickSound();
      setColIndex(cIdx);
      setUiState("ITEM_ZOOM");
      setItemIndex(0);
    },
    [playClickSound]
  );

  // Automatic Scanning Cycling Engine
  useEffect(() => {
    if (isEmergencyActive || isSettingsOpen) return;

    let startTime = Date.now();
    const timer = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(100, (elapsed / scanIntervalMs) * 100);
      setScanProgress(progress);

      if (elapsed >= scanIntervalMs) {
        startTime = Date.now();
        setScanProgress(0);

        if (uiState === "COLUMN_SCAN") {
          setColIndex((prev) => (prev + 1) % 4);
        } else {
          const maxItems = SCROLLABLE_COLUMNS[colIndex].items.length;
          setItemIndex((prev) => (prev + 1) % maxItems);
        }
      }
    }, 50);

    return () => clearInterval(timer);
  }, [uiState, colIndex, isEmergencyActive, isSettingsOpen, scanIntervalMs]);

  // Listen to live ESP32 hardware events (single_click / double_click / emergency_sos) via Firebase
  const hardwareHandlerRef = useRef({
    uiState,
    colIndex,
    handleSingleButtonPress,
    playClickSound,
    triggerBuzzer,
    speakText,
  });
  useEffect(() => {
    hardwareHandlerRef.current = {
      uiState,
      colIndex,
      handleSingleButtonPress,
      playClickSound,
      triggerBuzzer,
      speakText,
    };
  }, [uiState, colIndex, handleSingleButtonPress, playClickSound, triggerBuzzer, speakText]);

  useEffect(() => {
    if (!database || !deviceCode) return;
    let isInitial = true;
    let lastHandledId = null;

    const hwRef = query(ref(database, `users/${deviceCode}/commands`), limitToLast(1));
    const unsubscribe = onValue(
      hwRef,
      (snapshot) => {
        if (!snapshot.exists()) {
          isInitial = false;
          return;
        }
        const data = snapshot.val();
        const cmdId = Object.keys(data)[0];
        const cmd = data[cmdId];

        if (isInitial) {
          isInitial = false;
          lastHandledId = cmdId;
          return;
        }
        if (!cmd || cmdId === lastHandledId) return;
        lastHandledId = cmdId;

        const h = hardwareHandlerRef.current;
        if (cmd.event === "single_click") {
          h.playClickSound();
          setScanProgress(0);
          if (h.uiState === "COLUMN_SCAN") {
            setColIndex((prev) => (prev + 1) % SCROLLABLE_COLUMNS.length);
          } else {
            const maxItems = SCROLLABLE_COLUMNS[h.colIndex].items.length;
            setItemIndex((prev) => (prev + 1) % maxItems);
          }
        } else if (cmd.event === "double_click") {
          h.handleSingleButtonPress();
        } else if (cmd.event === "emergency_sos") {
          setIsEmergencyActive(true);
          h.triggerBuzzer();
          h.speakText("EMERGENCY ALERT ACTIVATED. CARETAKER HAS BEEN NOTIFIED.");
        }
      },
      () => {}
    );

    return () => unsubscribe();
  }, [deviceCode]);

  // Voice Command Processing
  const processVoiceTranscript = useCallback((rawTranscript) => {
    const text = rawTranscript.trim().toLowerCase();
    setLastSpeechCmd(text);

    if (text.includes("emergency") || text.includes("help") || text.includes("sos")) {
      triggerEmergency();
      return;
    }

    if (text.includes("select") || text.includes("choose") || text.includes("press") || text.includes("confirm") || text.includes("click")) {
      handleSingleButtonPress();
      return;
    }

    if (text.includes("back") || text.includes("unzoom") || text.includes("return")) {
      handleSingleButtonLongHold();
      return;
    }

    // Direct Phrase Matching
    for (let c = 0; c < SCROLLABLE_COLUMNS.length; c++) {
      const col = SCROLLABLE_COLUMNS[c];
      for (let r = 0; r < col.items.length; r++) {
        const item = col.items[r];
        if (item.keywords && item.keywords.some((kw) => text.includes(kw))) {
          handleTouchBypassItem(c, r);
          return;
        }
      }
    }
  }, [triggerEmergency, handleSingleButtonPress, handleSingleButtonLongHold, handleTouchBypassItem]);

  // Toggle Voice Recognition ON DEMAND
  const toggleListening = () => {
    if (typeof window === "undefined") return;
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Web Speech API is not supported in this browser.");
      return;
    }

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = false;
        recognition.lang = "en-US";

        recognition.onresult = (event) => {
          const lastIndex = event.results.length - 1;
          const transcript = event.results[lastIndex][0].transcript;
          processVoiceTranscript(transcript);
        };

        recognition.onerror = () => setIsListening(false);
        recognition.onend = () => setIsListening(false);

        recognition.start();
        recognitionRef.current = recognition;
        setIsListening(true);
      } catch (e) {
        setIsListening(false);
      }
    }
  };

  // 1-Button Keyboard Handler
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (isSettingsOpen) return;
      registerClick();

      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        if (!buttonPressStartRef.current) {
          buttonPressStartRef.current = Date.now();
        }
      } else if (e.key === "Escape" || e.key === "Backspace") {
        e.preventDefault();
        handleSingleButtonLongHold();
      } else if (e.key >= "1" && e.key <= "4") {
        handleTouchBypassColumn(parseInt(e.key) - 1);
      } else if (e.key === "e" || e.key === "E") {
        triggerEmergency();
      }
    };

    const handleKeyUp = (e) => {
      if (isSettingsOpen) return;
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        if (buttonPressStartRef.current) {
          const pressDuration = Date.now() - buttonPressStartRef.current;
          buttonPressStartRef.current = null;

          if (pressDuration >= 800) {
            handleSingleButtonLongHold();
          } else {
            handleSingleButtonPress();
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [handleSingleButtonPress, handleSingleButtonLongHold, handleTouchBypassColumn, isSettingsOpen, registerClick, triggerEmergency]);

  // Cleanup speech recognition, TTS, and AudioContext on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  return (
    <div
      onClick={registerClick}
      className={`min-h-screen flex flex-col bg-[#08090C] text-[#F4F4F5] relative overflow-hidden select-none transition-colors duration-300 ${
        isEmergencyActive ? "ring-8 ring-red-500 animate-pulse" : ""
      }`}
    >
      {toast && (
        <Toast
          type={toast.type}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}
      {/* Emergency Overlay Banner */}
      {isEmergencyActive && (
        <div className="bg-red-600 text-white px-6 py-4 flex items-center justify-between z-50 animate-bounce shadow-2xl">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-8 h-8 animate-spin" />
            <div>
              <h2 className="text-xl font-extrabold tracking-wide">
                EMERGENCY ALERT ACTIVE
              </h2>
              <p className="text-sm opacity-90">
                Caregiver & Admin Panel have been alerted with urgent priority!
              </p>
            </div>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsEmergencyActive(false);
            }}
            className="bg-white text-red-700 px-5 py-2 rounded-xl font-bold hover:bg-gray-100 transition-colors shadow-md"
          >
            Dismiss Alert
          </button>
        </div>
      )}

      {/* Header Bar (matches ESP32 Webserver Toolbar) */}
      <header className="px-4 sm:px-8 py-3.5 border-b border-white/[0.07] bg-[#0A0B0F]/85 backdrop-blur-2xl flex flex-wrap items-center justify-between gap-3 z-10">
        <div className="flex items-center gap-3.5">
          <button
            onClick={(e) => {
              e.stopPropagation();
              router.push("/dashboard");
            }}
            className="p-2.5 rounded-xl bg-[#131418] hover:bg-[#1E2027] border border-[#1E2027] text-[#9498A2] hover:text-white transition-colors"
            title="Back to Admin Dashboard"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="w-10 h-10 rounded-[14px] bg-[#C9A75C]/12 border border-[#C9A75C]/30 flex items-center justify-center shadow-[0_4px_12px_rgba(201,167,92,0.18)] shrink-0">
            <Eye className="w-5 h-5 text-[#C9A75C]" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <span className="font-extrabold text-lg text-[#F4F4F5] tracking-tight">
                EchoGaze
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#C9A75C]/15 text-[#C9A75C] border border-[#C9A75C]/30 flex items-center gap-1">
                <MousePointerClick className="w-3 h-3" /> {deviceCode}
              </span>
            </div>
            <p className="text-xs text-[#9498A2] font-semibold">
              {uiState === "COLUMN_SCAN" ? "COLUMN SCAN Mode" : "ITEM SCAN Mode"} · {(scanIntervalMs / 1000).toFixed(1)}s · Voice {voiceReadoutEnabled ? "ON" : "OFF"}
            </p>
          </div>
        </div>

        {/* Controls, Settings & Theme */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={toggleListening}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all border ${
              isListening
                ? "bg-red-500/20 text-red-400 border-red-500/40 animate-pulse"
                : "bg-[#C9A75C]/14 text-[#C9A75C] border-[#C9A75C]/30 hover:bg-[#C9A75C]/20"
            }`}
          >
            {isListening ? <Mic className="w-3.5 h-3.5 text-red-400 animate-bounce" /> : <MicOff className="w-3.5 h-3.5" />}
            <span>{isListening ? "Voice: ON" : "Enable Voice"}</span>
          </button>

          <button
            onClick={() => setIsSettingsOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-[#131418] hover:bg-[#1E2027] text-[#F4F4F5] border border-[#1E2027] transition-colors flex items-center gap-1.5 text-xs font-bold"
            title="Open Settings"
          >
            <Settings className="w-3.5 h-3.5 text-[#C9A75C]" />
            <span>Settings</span>
          </button>

          <ThemeToggle />

          <button
            onClick={(e) => {
              e.stopPropagation();
              triggerEmergency();
            }}
            className="bg-[#dc2626] hover:bg-[#ef4444] text-white font-extrabold text-xs px-4 py-2.5 rounded-xl shadow-[0_4px_16px_rgba(220,38,38,0.4)] flex items-center gap-1.5 transition-all active:scale-95"
            title="Press 4 times quickly or tap here for emergency"
          >
            <ShieldAlert className="w-4 h-4" />
            <span>SOS (4x)</span>
          </button>
        </div>
      </header>

      {/* Voice Recognition Command Feed */}
      {lastSpeechCmd && (
        <div className="bg-[#C9A75C]/14 border-b border-[#C9A75C]/30 px-6 py-2 text-center text-xs text-[#C9A75C] flex items-center justify-center gap-2">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Voice Heard: <strong>&quot;{lastSpeechCmd}&quot;</strong></span>
        </div>
      )}

      {/* Main 4 Columns Workspace */}
      <main className="flex-1 p-5 sm:px-8 sm:py-6 flex flex-col justify-center max-w-[1600px] mx-auto w-full z-10 overflow-hidden gap-4">
        
        {/* Navigation Status & Scanning Progress Bar */}
        <div className="space-y-2">
          <div className="bg-[#131418] border border-[#1E2027] px-5 py-3 rounded-[14px] flex flex-wrap items-center justify-between gap-3 shadow-[0_4px_20px_rgba(0,0,0,0.2)]">
            <div className="flex items-center gap-3">
              <Grid className="w-4 h-4 text-[#C9A75C]" />
              <span className="text-[13px] font-bold text-[#C9A75C]">
                {uiState === "COLUMN_SCAN"
                  ? `State: COLUMN_SCAN — scanning "${SCROLLABLE_COLUMNS[colIndex].title}" · tap to zoom`
                  : `State: ITEM_SCAN — "${SCROLLABLE_COLUMNS[colIndex].title}" · tap to select "${SCROLLABLE_COLUMNS[colIndex].items[itemIndex].label}"`}
              </span>
              {uiState === "ITEM_ZOOM" && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSingleButtonLongHold();
                  }}
                  className="px-3 py-1 rounded-lg bg-[#1E2027] hover:bg-[#C9A75C]/20 text-xs font-bold text-[#F4F4F5] flex items-center gap-1 transition-colors border border-white/10"
                >
                  <ArrowLeft className="w-3 h-3" /> Back
                </button>
              )}
            </div>

            <div className="text-xs text-[#9498A2] font-semibold flex items-center gap-2">
              <Volume2 className="w-3.5 h-3.5 text-[#C9A75C]" />
              <span>Voice Readout: {voiceReadoutEnabled ? "Active" : "Muted"}</span>
            </div>
          </div>

          {/* Auto-Scan Cycling Timer Progress Bar */}
          <div className="w-full bg-[#1E2027] h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-gradient-to-r from-[#C9A75C] to-[#9C7B3A] h-full transition-all duration-75 ease-linear shadow-[0_0_12px_rgba(201,167,92,0.6)]"
              style={{ width: `${scanProgress}%` }}
            />
          </div>
        </div>

        {/* 4 Columns Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 flex-1 items-stretch overflow-hidden">
          {SCROLLABLE_COLUMNS.map((columnData, cIdx) => {
            const isColumnSelected = colIndex === cIdx;

            return (
              <div
                key={cIdx}
                onClick={(e) => {
                  e.stopPropagation();
                  if (uiState === "COLUMN_SCAN") {
                    handleTouchBypassColumn(cIdx);
                  }
                }}
                className={`flex flex-col gap-3.5 p-[18px] rounded-[20px] transition-all duration-300 cursor-pointer border relative overflow-hidden bg-[#0A0B0F]/80 ${
                  isColumnSelected
                    ? uiState === "COLUMN_SCAN"
                      ? "border-[#C9A75C] shadow-[0_0_32px_rgba(201,167,92,0.3)] ring-2 ring-[#C9A75C] scale-[1.015] opacity-100"
                      : "border-[#C9A75C]/70 shadow-xl opacity-100"
                    : "border-[#1E2027] opacity-85 hover:opacity-100"
                }`}
              >
                {/* Column Header */}
                <div className="flex items-center justify-between pb-2.5 border-b border-[#1E2027] shrink-0">
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-[#9498A2] flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isColumnSelected ? "bg-[#C9A75C] shadow-[0_0_8px_#C9A75C]" : "bg-[#9498A2]/40"
                      }`}
                    />
                    {columnData.title}
                  </span>
                  {isColumnSelected && uiState === "COLUMN_SCAN" && (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#C9A75C]">
                      Active
                    </span>
                  )}
                </div>

                {/* Items List inside Column */}
                <div className="flex-1 overflow-y-auto max-h-[58vh] space-y-3.5 pr-1 scrollbar-thin scroll-smooth">
                  {columnData.items.map((item, rIdx) => {
                    const isItemHighlighted =
                      isColumnSelected && uiState === "ITEM_ZOOM" && itemIndex === rIdx;
                    const ItemIcon = item.Icon;

                    return (
                      <div
                        key={item.id}
                        ref={isItemHighlighted ? activeItemRef : null}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleTouchBypassItem(cIdx, rIdx);
                        }}
                        className={`p-4 rounded-[16px] flex items-center gap-3.5 transition-all duration-200 border cursor-pointer shadow-[0_2px_10px_rgba(0,0,0,0.12)] ${
                          isItemHighlighted
                            ? "bg-gradient-to-br from-[#C9A75C] to-[#9C7B3A] text-[#0a0a0a] border-white ring-2 ring-[#C9A75C] shadow-[0_0_32px_rgba(201,167,92,0.5)] scale-[1.03]"
                            : item.id === "emergency"
                            ? "bg-[#7f1d1d]/35 border-red-500/50 text-red-100 hover:bg-[#7f1d1d]/55"
                            : "bg-[#1E2027]/50 border-[#1E2027] text-[#F4F4F5] hover:bg-[#1E2027]/80"
                        }`}
                      >
                        <div className={`w-11 h-11 rounded-xl border shrink-0 flex items-center justify-center ${
                          isItemHighlighted
                            ? "bg-black/15 border-black/15 text-[#0a0a0a]"
                            : item.id === "emergency"
                            ? "bg-[#131418] border-red-500/30 text-red-400"
                            : "bg-[#131418] border-[#1E2027] text-[#C9A75C]"
                        }`}>
                          <ItemIcon className="w-5 h-5" />
                        </div>

                        <div className="flex-1 min-w-0">
                          <h3 className={`font-bold text-[15px] leading-tight truncate tracking-[-0.2px] ${
                            isItemHighlighted ? "text-[#0a0a0a]" : "text-[#F4F4F5]"
                          }`}>
                            {item.label}
                          </h3>
                          <p className={`text-xs truncate mt-0.5 ${
                            isItemHighlighted ? "text-[#0a0a0a]/75" : "text-[#9498A2]"
                          }`}>
                            {item.phrase}
                          </p>
                        </div>

                        {isItemHighlighted && (
                          <ChevronRight className="w-5 h-5 text-[#0a0a0a] shrink-0" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* Footer Switch Console (matches ESP32 Webserver Action Bar) */}
      <footer
        onClick={(e) => e.stopPropagation()}
        className="px-6 sm:px-8 py-3.5 bg-[#0A0B0F]/85 backdrop-blur-2xl border-t border-white/[0.07] flex flex-col gap-3 z-10"
      >
        <div className="text-xs text-[#9498A2] text-center flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <span>
            <kbd className="font-mono text-[11px] font-bold bg-[#131418] border border-[#1E2027] text-[#C9A75C] px-2 py-0.5 rounded-md mr-1.5">
              Space / Tap
            </kbd>
            Select / Zoom
          </span>
          <span>
            <kbd className="font-mono text-[11px] font-bold bg-[#131418] border border-[#1E2027] text-[#C9A75C] px-2 py-0.5 rounded-md mr-1.5">
              Hold (&gt;1s) / Esc
            </kbd>
            Back
          </span>
          <span>
            <kbd className="font-mono text-[11px] font-bold bg-[#131418] border border-[#1E2027] text-[#C9A75C] px-2 py-0.5 rounded-md mr-1.5">
              4x Taps
            </kbd>
            Emergency SOS
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-9">
          {/* Circular Switch Button with Progress Ring */}
          <div className="relative w-[72px] h-[72px] shrink-0">
            <div
              className="absolute inset-0 rounded-full transition-all duration-75"
              style={{
                background: `conic-gradient(#C9A75C ${scanProgress}%, #1E2027 0)`,
              }}
            />
            <button
              type="button"
              onClick={handleSingleButtonPress}
              className="absolute inset-1.5 rounded-full bg-[#131418] hover:bg-[#1E2027] border border-[#1E2027] text-[#F4F4F5] text-[10px] font-extrabold tracking-[0.06em] flex items-center justify-center active:scale-95 transition-all"
              title="Press this single button to select or zoom"
            >
              SWITCH
            </button>
          </div>

          <div className="flex flex-col gap-1 text-xs text-[#9498A2] min-w-[200px]">
            <div className="flex items-center justify-between gap-4">
              <span>Scan position</span>
              <strong className="text-[#F4F4F5]">
                Col {colIndex + 1} · {uiState === "COLUMN_SCAN" ? "Column" : `Item ${itemIndex + 1}`}
              </strong>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span>Mode</span>
              <strong className="text-[#C9A75C]">{uiState}</strong>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleSingleButtonPress}
              className="px-6 py-3 rounded-[14px] bg-gradient-to-br from-[#C9A75C] to-[#9C7B3A] text-[#0a0a0a] font-extrabold text-xs shadow-[0_4px_16px_rgba(201,167,92,0.3)] hover:shadow-[0_6px_24px_rgba(201,167,92,0.45)] transition-all active:scale-95"
            >
              SELECT ✓
            </button>
            <button
              type="button"
              onClick={handleSingleButtonLongHold}
              className="px-5 py-3 rounded-[14px] border border-[#1E2027] text-[#9498A2] hover:text-white hover:bg-[#1E2027]/50 font-extrabold text-xs transition-all active:scale-95"
            >
              BACK ↩
            </button>
          </div>
        </div>
      </footer>

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        scanSpeed={scanIntervalMs}
        setScanSpeed={setScanIntervalMs}
        voiceEnabled={voiceReadoutEnabled}
        setVoiceEnabled={setVoiceReadoutEnabled}
        deviceCode={deviceCode}
        onDeviceCodeChange={setDeviceCode}
      />
    </div>
  );
}
