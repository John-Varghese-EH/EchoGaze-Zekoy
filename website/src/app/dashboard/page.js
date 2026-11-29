"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { Database, Sparkles, BellRing, RotateCcw } from "lucide-react";
import Sidebar from "@/components/Sidebar";
import CommandFeed from "@/components/CommandFeed";
import CommandHistoryTable from "@/components/CommandHistoryTable";
import PatientProfileHeader from "@/components/PatientProfileHeader";
import EmergencyAlertBanner from "@/components/EmergencyAlertBanner";

import { useAuth } from "@/hooks/useAuth";
import { useCommands } from "@/hooks/useCommands";
import Toast from "@/components/Toast";
import { format } from "date-fns";
import { ref, onValue, query, limitToLast } from "firebase/database";
import { auth, database } from "@/lib/firebase";
import { PATIENT_GRID_COLUMNS } from "@/lib/patient-grid";

const createSampleCommands = () => {
  const now = Date.now();
  return [
    {
      id: `demo_${now - 45000}`,
      event: "water",
      phrase: "I need water to drink",
      category: "Essential Needs",
      emoji: "💧",
      status: "COMPLETED",
      timestamp: now - 45000,
      device_id: "ECHO-A4F2",
      patientName: "Aarav Sharma",
    },
    {
      id: `demo_${now - 180000}`,
      event: "bed_up",
      phrase: "Please raise the head of my bed",
      category: "Room Controls",
      emoji: "🛌",
      status: "COMPLETED",
      timestamp: now - 180000,
      device_id: "ECHO-A4F2",
      patientName: "Aarav Sharma",
    },
    {
      id: `demo_${now - 420000}`,
      event: "medicine",
      phrase: "I need my scheduled medicine",
      category: "Medical",
      emoji: "💊",
      status: "COMPLETED",
      timestamp: now - 420000,
      device_id: "ECHO-B8C1",
      patientName: "Meera Nair",
    },
    {
      id: `demo_${now - 900000}`,
      event: "nurse",
      phrase: "Please send the nurse immediately",
      category: "Medical",
      emoji: "🩺",
      status: "COMPLETED",
      timestamp: now - 900000,
      device_id: "ECHO-B8C1",
      patientName: "Meera Nair",
    },
    {
      id: `demo_${now - 1800000}`,
      event: "thanks",
      phrase: "Thank you so much",
      category: "Social",
      emoji: "🙏",
      status: "COMPLETED",
      timestamp: now - 1800000,
      device_id: "ECHO-C2D9",
      patientName: "Rohan Verma",
    },
  ];
};

const ACK_STORAGE_KEY = "echogaze_acked_emergencies";
const EMULATED_STORAGE_KEY = "echogaze_emulated_selections";
const HANDLED_STORAGE_KEY = "echogaze_handled_commands";
const DEMO_STORAGE_KEY = "echogaze_demo_commands";

const loadStoredSet = (key) => {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed) : new Set();
  } catch {
    return new Set();
  }
};

const loadStoredArray = (key) => {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState("overview");
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [toast, setToast] = useState(null);

  // Active Emergency State
  const [activeEmergency, setActiveEmergency] = useState(null);
  const [acknowledgedEmergencies, setAcknowledgedEmergencies] = useState(() => loadStoredSet(ACK_STORAGE_KEY));
  const [handledIds, setHandledIds] = useState(() => loadStoredSet(HANDLED_STORAGE_KEY));
  const [isAdmin, setIsAdmin] = useState(false);
  const [assignedPatients, setAssignedPatients] = useState([]);
  const [patientStatuses, setPatientStatuses] = useState({});
  const [lastSeenNormalId, setLastSeenNormalId] = useState(null);
  const [demoCommands, setDemoCommands] = useState(() => loadStoredArray(DEMO_STORAGE_KEY));
  const [emulatedSelections, setEmulatedSelections] = useState(() => loadStoredArray(EMULATED_STORAGE_KEY));
  const [demoMode, setDemoMode] = useState(() => loadStoredArray(DEMO_STORAGE_KEY).length > 0);
  const hardwareScanStateRef = useRef({});
  const lastHandledCmdRef = useRef({});

  useEffect(() => {
    try {
      localStorage.setItem(EMULATED_STORAGE_KEY, JSON.stringify(emulatedSelections.slice(0, 50)));
    } catch {}
  }, [emulatedSelections]);

  useEffect(() => {
    try {
      if (demoMode && demoCommands.length > 0) {
        localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(demoCommands.slice(0, 50)));
      } else {
        localStorage.removeItem(DEMO_STORAGE_KEY);
      }
    } catch {}
  }, [demoMode, demoCommands]);

  const acknowledgeEmergencyId = useCallback((id) => {
    if (!id) return;
    setAcknowledgedEmergencies((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      try {
        localStorage.setItem(ACK_STORAGE_KEY, JSON.stringify(Array.from(next).slice(-200)));
      } catch {}
      return next;
    });
  }, []);

  const toggleHandledId = useCallback((id) => {
    if (!id) return;
    setHandledIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      try {
        localStorage.setItem(HANDLED_STORAGE_KEY, JSON.stringify(Array.from(next).slice(-200)));
      } catch {}
      return next;
    });
  }, []);

  const { commands: liveCommands, loading: commandsLoading } = useCommands(assignedPatients, isAdmin);
  const rawCommands = [
    ...emulatedSelections,
    ...(demoMode ? demoCommands : []),
    ...liveCommands,
  ];
  const seenIds = new Set();
  const commands = rawCommands.filter((cmd) => {
    if (!cmd?.id || seenIds.has(cmd.id)) return false;
    seenIds.add(cmd.id);
    return true;
  });

  const handleLoadSampleData = useCallback(() => {
    const samples = createSampleCommands();
    setDemoCommands(samples);
    setDemoMode(true);
    setAssignedPatients((prev) =>
      prev.length > 0 ? prev : ["ECHO-A4F2", "ECHO-B8C1", "ECHO-C2D9"]
    );
    setPatientStatuses((prev) => ({
      ...prev,
      "ECHO-A4F2": { status: "Normal Request", latestCmd: samples[0] },
      "ECHO-B8C1": { status: "Stable", latestCmd: samples[2] },
      "ECHO-C2D9": { status: "Stable", latestCmd: samples[4] },
    }));
    setToast({
      type: "success",
      message: "Sample patient & command data loaded for live demo.",
    });
  }, []);

  const handleSimulateEmergency = useCallback(() => {
    const sosCmd = {
      id: `demo_sos_${Date.now()}`,
      event: "emergency_sos",
      phrase: "URGENT EMERGENCY ALERT: Patient triggered 4x SOS switch!",
      category: "Emergency",
      emoji: "🚨",
      status: "EMERGENCY",
      timestamp: Date.now(),
      device_id: "ECHO-A4F2",
      patientName: "Aarav Sharma",
    };
    setDemoMode(true);
    setDemoCommands((prev) => [sosCmd, ...prev]);
    setActiveEmergency(sosCmd);
  }, []);

  const handleClearSampleData = useCallback(() => {
    setDemoCommands([]);
    setDemoMode(false);
    setActiveEmergency(null);
    try {
      localStorage.removeItem(DEMO_STORAGE_KEY);
    } catch {}
    setToast({ type: "info", message: "Sample demo data cleared." });
  }, []);

  // --- PREVIEW MOCK MODE ---
  const activeUser = user || {
    uid: "mock-123",
    email: "dr.patel@echogaze.org",
    displayName: "Dr. Priya Patel",
  };

  useEffect(() => {
    if (!database) {
      setIsAdmin(true);
      return;
    }
    if (!user || user.isAnonymous) {
      setIsAdmin(true); // Mock admin for preview
      return;
    }
    const roleRef = ref(database, `roles/${user.uid}/role`);
    const unsubscribe = onValue(
      roleRef,
      (snapshot) => {
        setIsAdmin(snapshot.val() === "admin");
      },
      () => {
        setIsAdmin(false);
      }
    );
    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    if (!database) return;
    if (!user || user.isAnonymous) {
      // For preview mode, show all users in the DB
      const usersRef = ref(database, 'users');
      const unsub = onValue(
        usersRef,
        (snapshot) => {
          const nextIds = snapshot.exists() ? Object.keys(snapshot.val()) : ["ECHO-001"];
          setAssignedPatients((prev) =>
            prev.length === nextIds.length && prev.every((id, i) => id === nextIds[i])
              ? prev
              : nextIds
          );
        },
        () => {
          setAssignedPatients((prev) => (prev.length === 1 && prev[0] === "ECHO-001" ? prev : ["ECHO-001"]));
        }
      );
      return () => unsub();
    }
    const assignmentsRef = ref(database, `assignments/${user.uid}`);
    const unsubscribe = onValue(
      assignmentsRef,
      (snapshot) => {
        const nextIds = snapshot.exists()
          ? Object.keys(snapshot.val()).filter((k) => snapshot.val()[k] === true)
          : [];
        setAssignedPatients((prev) =>
          prev.length === nextIds.length && prev.every((id, i) => id === nextIds[i])
            ? prev
            : nextIds
        );
      },
      () => {
        setAssignedPatients([]);
      }
    );
    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    if (!database || assignedPatients.length === 0) return;
    const unsubs = [];
    const initialSeen = new Set();

    assignedPatients.forEach(pId => {
      if (!hardwareScanStateRef.current[pId]) {
        hardwareScanStateRef.current[pId] = { mode: "COLUMN_SCAN", colIndex: 0, itemIndex: 0 };
      }

      const pCommandsRef = query(ref(database, `users/${pId}/commands`), limitToLast(1));
      const u = onValue(
        pCommandsRef,
        (snapshot) => {
          let status = "Stable";
          let latestCmd = null;
          let scanCursor = null;

          if (snapshot.exists()) {
            const data = snapshot.val();
            const keys = Object.keys(data);
            const cmdId = keys[0];
            latestCmd = { ...data[cmdId], id: cmdId };

            const isInitial = !initialSeen.has(pId);
            initialSeen.add(pId);
            const isNewCmd = !isInitial && lastHandledCmdRef.current[pId] !== cmdId;
            lastHandledCmdRef.current[pId] = cmdId;

            if (isNewCmd && (latestCmd.event === "single_click" || latestCmd.event === "double_click")) {
              const scan = hardwareScanStateRef.current[pId];
              const col = PATIENT_GRID_COLUMNS[scan.colIndex];

              if (latestCmd.event === "single_click") {
                if (scan.mode === "COLUMN_SCAN") {
                  scan.colIndex = (scan.colIndex + 1) % PATIENT_GRID_COLUMNS.length;
                  const nextCol = PATIENT_GRID_COLUMNS[scan.colIndex];
                  scanCursor = `Scanning: ${nextCol.title}`;
                } else {
                  scan.itemIndex = (scan.itemIndex + 1) % col.items.length;
                  const nextItem = col.items[scan.itemIndex];
                  scanCursor = `Scanning: ${nextItem.label}`;
                }
              } else if (latestCmd.event === "double_click") {
                if (scan.mode === "COLUMN_SCAN") {
                  scan.mode = "ITEM_ZOOM";
                  scan.itemIndex = 0;
                  scanCursor = `Zoomed: ${col.title} → ${col.items[0].label}`;
                } else {
                  const selectedItem = col.items[scan.itemIndex];
                  const isItemSos = selectedItem.id === "emergency";
                  const resolvedCmd = {
                    ...latestCmd,
                    id: `${cmdId}_resolved`,
                    event: selectedItem.id,
                    phrase: selectedItem.phrase,
                    label: selectedItem.label,
                    emoji: selectedItem.emoji,
                    category: isItemSos ? "Emergency" : col.category,
                    status: isItemSos ? "EMERGENCY" : "COMPLETED",
                    timestamp: Date.now(),
                    device_id: latestCmd.device_id || pId,
                  };

                  latestCmd = resolvedCmd;
                  setEmulatedSelections((prev) => [resolvedCmd, ...prev].slice(0, 50));

                  // Reset scan state after selection
                  scan.mode = "COLUMN_SCAN";
                  scan.colIndex = 0;
                  scan.itemIndex = 0;
                  scanCursor = `Selected: ${selectedItem.label}`;
                }
              }
            } else if (isNewCmd && (latestCmd.event === "selection" || latestCmd.event === "grid_selection")) {
              hardwareScanStateRef.current[pId] = { mode: "COLUMN_SCAN", colIndex: 0, itemIndex: 0 };
              scanCursor = `Selected: ${latestCmd.label || latestCmd.phrase || "Request"}`;
            }

            if (latestCmd.status === "EMERGENCY" || latestCmd.category === "Emergency") {
              status = "Emergency";
            } else {
              status = "Normal Request";
            }
          }

          setPatientStatuses(prev => ({
            ...prev,
            [pId]: {
              status,
              latestCmd,
              scanCursor: scanCursor || prev[pId]?.scanCursor || null,
            }
          }));
        },
        () => {}
      );
      unsubs.push(u);
    });

    return () => unsubs.forEach(u => u());
  }, [assignedPatients]);

  useEffect(() => {
    const now = Date.now();
    const emergencyPatients = Object.values(patientStatuses).filter(
      (p) => p.status === "Emergency" && p.latestCmd?.id
    );
    const unacknowledged = emergencyPatients.filter((p) => {
      const cmd = p.latestCmd;
      if (acknowledgedEmergencies.has(cmd.id)) return false;
      // Ignore stale web-originated emergencies older than 5 minutes
      if (cmd.timestamp && cmd.timestamp > 1000000000000 && now - cmd.timestamp > 5 * 60 * 1000) {
        return false;
      }
      return true;
    });
    
    if (unacknowledged.length > 0) {
      setActiveEmergency(unacknowledged[0].latestCmd);
    } else if (!demoMode) {
      setActiveEmergency(null);
    }
    
    const normalPatients = Object.values(patientStatuses).filter(
      (p) => p.status === "Normal Request" && p.latestCmd?.id
    );
    if (normalPatients.length > 0) {
      const latestNormal = [...normalPatients].sort((a, b) =>
        b.latestCmd.id.localeCompare(a.latestCmd.id)
      )[0].latestCmd;
      
      // Use Firebase Push ID native chronological sorting to avoid timestamp bugs
      if (latestNormal.id !== lastSeenNormalId) {
        setLastSeenNormalId(latestNormal.id);
        
        const rawPhrase = latestNormal.phrase || latestNormal.label || "assistance";
        const patientId = latestNormal.device_id || "Unknown";
        
        setToast({ 
          type: "info", 
          message: `Patient ${patientId.substring(0, 8)} requested: "${rawPhrase}"` 
        });
      }
    }
  }, [patientStatuses, lastSeenNormalId, acknowledgedEmergencies, demoMode]);

  useEffect(() => {
    if (!authLoading && !user && auth) {
      router.push("/login");
    }
  }, [user, authLoading, router]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-zinc-800 border-t-zinc-400 rounded-full animate-spin" />
      </div>
    );
  }


  return (
    <div className="min-h-screen flex bg-zinc-950 text-zinc-100 font-inter relative overflow-hidden">
      <div className="relative z-10 w-full flex">
        {/* Emergency Siren Alert Banner */}
        <EmergencyAlertBanner
          emergencyData={activeEmergency}
          onAcknowledge={() => {
            if (activeEmergency) {
              acknowledgeEmergencyId(activeEmergency.id);
              setActiveEmergency(null);
            }
          }}
        />

      {toast && (
        <Toast
          type={toast.type}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}

      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} isAdmin={isAdmin} />

      <main className="flex-1 overflow-y-auto w-full md:w-auto">
        <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8 animate-fade-up">
          
          {/* Dashboard Header */}
          <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6 pt-10 md:pt-0 pb-4 border-b border-white/5">
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-blue-500/20 to-purple-500/20 rounded-lg blur-lg opacity-0 group-hover:opacity-100 transition duration-700 pointer-events-none"></div>
              <h1 className="relative text-3xl md:text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-zinc-100 to-zinc-400 mb-2 tracking-tight" style={{ fontFamily: "'Instrument Serif', serif" }}>
                {activeTab === "overview" && "Patient Monitoring & Admin Dashboard"}
                {activeTab === "analytics" && "AI Intent & Clinical Vitals"}
                {activeTab === "devices" && "Connected Devices & Hardware"}
                {activeTab === "history" && "Command History & Audit Logs"}
                {activeTab === "settings" && "Account & Facility Settings"}
              </h1>
              <p className="text-zinc-500 text-sm font-medium tracking-wide">
                {format(new Date(), "EEEE, MMMM do, yyyy")} <span className="opacity-50 mx-2">•</span> <span className="text-blue-400/80 uppercase text-[11px] tracking-widest">EchoGaze Caregiver Console</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={handleLoadSampleData}
                className="px-3.5 py-2 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/20 text-xs font-semibold flex items-center gap-2 transition-colors"
              >
                <Database className="w-3.5 h-3.5" />
                Load Sample Data
              </button>
              <button
                onClick={handleSimulateEmergency}
                className="px-3.5 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 text-xs font-semibold flex items-center gap-2 transition-colors"
              >
                <BellRing className="w-3.5 h-3.5" />
                Simulate SOS
              </button>
              {demoMode && (
                <button
                  onClick={handleClearSampleData}
                  className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 border border-zinc-800 text-xs font-medium flex items-center gap-1.5 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Clear Demo
                </button>
              )}
              <div className="text-right hidden md:block ml-2">
                <div className="text-sm font-medium text-zinc-200">{activeUser.displayName || activeUser.email}</div>
                <div className="text-xs text-zinc-500">Attending Caregiver</div>
              </div>
              <div className="w-10 h-10 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-300 font-medium shadow-sm">
                {(activeUser.displayName || activeUser.email || "U").charAt(0).toUpperCase()}
              </div>
            </div>
          </header>

          {/* Patient Profile Header */}
          <PatientProfileHeader user={activeUser} emergencyCount={activeEmergency ? 1 : 0} />

          {/* OVERVIEW TAB */}
          {activeTab === "overview" && (
            <div className="space-y-8">
              {assignedPatients.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
                  {assignedPatients.map(pId => {
                    const rawStatusData = patientStatuses[pId] || { status: "Stable" };
                    const isAcked =
                      rawStatusData.status === "Emergency" &&
                      rawStatusData.latestCmd?.id &&
                      acknowledgedEmergencies.has(rawStatusData.latestCmd.id);
                    const statusData = isAcked
                      ? { ...rawStatusData, status: "Stable" }
                      : rawStatusData;
                    const bgColor = statusData.status === "Emergency" ? "bg-red-500/20 border-red-500/50" : 
                                    statusData.status === "Normal Request" ? "bg-yellow-500/20 border-yellow-500/50" : 
                                    "bg-green-500/10 border-green-500/30";
                    const textColor = statusData.status === "Emergency" ? "text-red-400" : 
                                      statusData.status === "Normal Request" ? "text-yellow-400" : 
                                      "text-green-400";
                    const glow = statusData.status === "Emergency" ? "group-hover:shadow-[0_0_20px_rgba(239,68,68,0.2)]" : 
                                 statusData.status === "Normal Request" ? "group-hover:shadow-[0_0_20px_rgba(234,179,8,0.2)]" : 
                                 "group-hover:shadow-[0_0_20px_rgba(34,197,94,0.1)]";

                    return (
                      <div key={pId} className={`group p-6 rounded-3xl border ${bgColor} ${glow} flex flex-col justify-between transition-all duration-700 hover:-translate-y-2 hover:bg-opacity-40 relative overflow-hidden bg-gradient-to-br from-zinc-900 to-zinc-950/50 backdrop-blur-md`}>
                        <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none group-hover:bg-white/10 transition-colors duration-700"></div>
                        <div className="flex justify-between items-start mb-4 relative z-10">
                          <div>
                             <h3 className="font-semibold text-zinc-100 text-xl tracking-tight mb-1">Patient {pId.slice(0,6)}</h3>
                             <div className="text-xs text-zinc-500 font-medium flex items-center gap-2">Room 304 <span className="w-1 h-1 rounded-full bg-zinc-700"></span> Bed B</div>
                          </div>
                          <div className={`w-3 h-3 rounded-full shadow-[0_0_10px_currentColor] ${statusData.status === "Emergency" ? "bg-red-500 text-red-500 animate-pulse" : statusData.status === "Normal Request" ? "bg-yellow-500 text-yellow-500" : "bg-green-500 text-green-500"}`}></div>
                        </div>
                        {statusData.latestCmd && (
                          <p className="text-xs text-zinc-300/90 bg-black/30 border border-white/5 rounded-xl px-3 py-2 line-clamp-2 relative z-10">
                            <span className="mr-1.5">{statusData.latestCmd.emoji || "💬"}</span>
                            {statusData.latestCmd.phrase || statusData.latestCmd.label || statusData.latestCmd.event}
                          </p>
                        )}
                        {statusData.scanCursor && (
                          <p className="mt-2 text-[11px] font-mono text-blue-400/90 truncate relative z-10">
                            {statusData.scanCursor}
                          </p>
                        )}
                        <div className="mt-4 flex items-center justify-between relative z-10 border-t border-white/5 pt-4">
                          <p className={`text-sm font-semibold ${textColor} px-3 py-1.5 bg-black/40 rounded-lg backdrop-blur-md inline-flex items-center gap-2 border border-white/5 shadow-inner`}>
                            {statusData.status}
                          </p>
                          <button
                            onClick={() => setActiveTab("history")}
                            className="text-xs font-medium text-zinc-500 group-hover:text-blue-400 transition-colors uppercase tracking-widest flex items-center gap-1"
                          >
                            Details <span className="text-[10px]">&rarr;</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              {/* Live Feed */}
              <div className="group bg-zinc-900/40 backdrop-blur-xl border border-white/5 hover:border-white/10 rounded-3xl p-6 md:p-8 flex flex-col max-h-[700px] transition-all duration-700 relative overflow-hidden shadow-2xl">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[120%] h-[1px] bg-gradient-to-r from-transparent via-blue-500/20 to-transparent pointer-events-none group-hover:via-blue-500/50 transition-all duration-1000 group-hover:w-[150%]"></div>
                <div className="absolute -top-24 -right-24 w-64 h-64 bg-blue-500/5 rounded-full blur-3xl pointer-events-none"></div>
                <div className="flex justify-between items-center mb-6 relative z-10 border-b border-white/5 pb-4">
                  <h2 className="text-lg font-semibold text-zinc-100 flex items-center gap-3 tracking-wide" style={{ fontFamily: "'Instrument Serif', serif" }}>
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-blue-500"></span>
                    </span>
                    Live Request Feed
                    {demoMode && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-sans uppercase tracking-wider bg-blue-500/20 text-blue-400 border border-blue-500/30 flex items-center gap-1">
                        <Sparkles className="w-3 h-3" /> Demo Active
                      </span>
                    )}
                  </h2>
                  <span className="text-xs font-mono text-zinc-400 bg-zinc-950/80 border border-white/10 px-2.5 py-1 rounded-lg">
                    {commands.length} {commands.length === 1 ? "request" : "requests"}
                  </span>
                </div>
                <CommandFeed
                  commands={commands}
                  loading={commandsLoading && !demoMode}
                  handledIds={handledIds}
                  onToggleHandled={toggleHandledId}
                />
              </div>
            </div>
          )}



          {/* HISTORY TAB */}
          {activeTab === "history" && (
            <div className="animate-fade-up">
              <CommandHistoryTable commands={commands} />
            </div>
          )}

          {/* SETTINGS TAB */}
          {activeTab === "settings" && (
            <div className="max-w-2xl space-y-6 animate-fade-up">
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8">
                <h2 className="text-base font-medium text-zinc-200 mb-6">Caregiver & Facility Profile</h2>
                <div className="space-y-5">
                  <div>
                    <label className="block text-xs font-medium text-zinc-500 mb-2">Caretaker Email</label>
                    <div className="text-zinc-200 bg-zinc-950 px-4 py-3 rounded-xl border border-zinc-800">
                      {activeUser.email}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-500 mb-2">Caregiver Name</label>
                    <div className="text-zinc-200 bg-zinc-950 px-4 py-3 rounded-xl border border-zinc-800">
                      {activeUser.displayName || "Guest (Preview Mode)"}
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-red-500/5 border border-red-500/20 rounded-2xl p-8 relative overflow-hidden">
                <h2 className="text-base font-medium text-red-400 mb-2 relative z-10">Facility Danger Zone</h2>
                <p className="text-sm text-zinc-400 mb-6 relative z-10">Resetting patient profile or unpairing devices is permanent.</p>
                <button
                  onClick={() =>
                    setToast({
                      type: "info",
                      message: "Hardware unpairing requires an authenticated admin session with a paired device.",
                    })
                  }
                  className="bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20 px-6 py-2.5 rounded-lg font-medium transition-colors relative z-10 text-sm"
                >
                  Unpair Hardware Device
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
      </div>
    </div>
  );
}
