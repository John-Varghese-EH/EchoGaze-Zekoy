import { useState, useEffect } from "react";
import { MessageSquare, Clock, CheckCircle2, Circle, Radio, ShieldAlert } from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";

export default function CommandFeed({
  commands = [],
  loading = false,
  handledIds = new Set(),
  onToggleHandled,
}) {
  const [pulseId, setPulseId] = useState(null);

  useEffect(() => {
    if (commands.length > 0) {
      const latest = commands[0].id;
      setPulseId(latest);
      const timer = setTimeout(() => setPulseId(null), 2000);
      return () => clearTimeout(timer);
    }
  }, [commands]);

  if (loading) {
    return (
      <div className="flex flex-col gap-3.5">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="bg-zinc-950/80 border border-zinc-800/80 p-5 rounded-2xl h-24 animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (commands.length === 0) {
    return (
      <div className="bg-zinc-950/60 border border-white/5 p-12 rounded-2xl text-center flex flex-col items-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-[#C9A75C]/10 border border-[#C9A75C]/25 flex items-center justify-center text-[#C9A75C]">
          <MessageSquare className="w-6 h-6" />
        </div>
        <p className="text-zinc-200 text-sm font-semibold">Waiting for patient requests</p>
        <p className="text-zinc-500 text-xs max-w-sm">
          Selections from the ESP32 switch, local webserver, or Patient Grid will appear here in real time and persist across reloads.
        </p>
      </div>
    );
  }

  const getSourceLabel = (cmd) => {
    if (cmd.status === "EMERGENCY" || cmd.category === "Emergency" || cmd.event === "emergency_sos") {
      return "Emergency SOS";
    }
    if (String(cmd.id || "").endsWith("_resolved")) return "Hardware Switch";
    if (cmd.event === "selection") return "Local Webserver";
    if (cmd.event === "single_click" || cmd.event === "double_click") return "ESP32 Signal";
    return "Patient Grid";
  };

  return (
    <div className="flex flex-col gap-3.5 overflow-y-auto max-h-[650px] pr-2 scrollbar-thin scrollbar-thumb-zinc-700 scrollbar-track-transparent">
      {commands.map((cmd) => {
        const isEmergency = cmd.category === "Emergency" || cmd.status === "EMERGENCY";
        const isHandled = handledIds.has(cmd.id);
        const isValidTs =
          cmd.timestamp &&
          cmd.timestamp > 1000000000000 &&
          !Number.isNaN(new Date(cmd.timestamp).getTime());

        const pulseClass =
          pulseId === cmd.id
            ? isEmergency
              ? "ring-2 ring-red-500 shadow-[0_0_24px_rgba(239,68,68,0.3)]"
              : "ring-2 ring-[#C9A75C] shadow-[0_0_20px_rgba(201,167,92,0.22)]"
            : "";

        const sourceLabel = getSourceLabel(cmd);
        const primaryText = cmd.phrase || cmd.label || cmd.event || "Assistive Command";

        return (
          <div
            key={cmd.id}
            className={`p-4 sm:p-5 rounded-2xl flex flex-col md:flex-row items-start md:items-center gap-4 transition-all duration-300 border ${
              isEmergency
                ? "bg-red-500/[0.07] border-red-500/35 hover:bg-red-500/[0.11]"
                : isHandled
                ? "bg-zinc-950/60 border-white/5 opacity-70 hover:opacity-95"
                : "bg-zinc-900/80 border-white/10 hover:border-[#C9A75C]/40 hover:bg-zinc-900"
            } ${pulseClass}`}
          >
            {/* Icon */}
            <div
              className={`w-13 h-13 rounded-2xl flex items-center justify-center text-2xl shrink-0 border shadow-inner ${
                isEmergency
                  ? "bg-red-500/20 border-red-500/40 text-red-400"
                  : isHandled
                  ? "bg-zinc-950 border-zinc-800"
                  : "bg-[#C9A75C]/10 border-[#C9A75C]/25"
              }`}
            >
              {cmd.emoji || "💬"}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0 w-full space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold tracking-wide border ${
                    isEmergency
                      ? "bg-red-500/20 text-red-400 border-red-500/30"
                      : "bg-[#C9A75C]/15 text-[#C9A75C] border-[#C9A75C]/30"
                  }`}
                >
                  {isEmergency && <ShieldAlert className="w-3 h-3" />}
                  {cmd.category || "General"}
                </span>

                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider bg-white/5 text-zinc-400 border border-white/10">
                  <Radio className="w-2.5 h-2.5 text-emerald-400" />
                  {sourceLabel}
                </span>

                <span className="text-xs text-zinc-500 font-medium flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {isValidTs
                    ? `${formatDistanceToNow(cmd.timestamp, { addSuffix: true })} · ${format(
                        cmd.timestamp,
                        "h:mm a"
                      )}`
                    : "Live Event"}
                </span>
              </div>

              <div className="flex flex-wrap items-baseline gap-2">
                {cmd.label && cmd.label !== primaryText && (
                  <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                    {cmd.label}:
                  </span>
                )}
                <p
                  className={`text-sm sm:text-base font-semibold leading-snug ${
                    isEmergency
                      ? "text-red-200"
                      : isHandled
                      ? "text-zinc-400 line-through decoration-zinc-600"
                      : "text-zinc-100"
                  }`}
                >
                  {primaryText}
                </p>
              </div>
            </div>

            {/* Patient Unit & Action */}
            <div className="w-full md:w-auto pt-3 md:pt-0 border-t md:border-t-0 md:border-l border-white/10 md:pl-4 flex items-center justify-between md:flex-col md:items-end gap-2 shrink-0">
              <div className="flex items-center gap-2 text-xs">
                <span className="text-zinc-500">{cmd.patientName || "Unit"}</span>
                <span className="text-zinc-300 font-mono text-[11px] bg-zinc-950 px-2 py-0.5 rounded border border-zinc-800">
                  {cmd.device_id ? cmd.device_id.slice(0, 12) : "ECHO-UNIT"}
                </span>
              </div>

              {onToggleHandled && (
                <button
                  type="button"
                  onClick={() => onToggleHandled(cmd.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all border ${
                    isHandled
                      ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/25"
                      : "bg-white/5 text-zinc-300 border-white/10 hover:border-[#C9A75C]/50 hover:text-[#C9A75C]"
                  }`}
                >
                  {isHandled ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" /> Handled
                    </>
                  ) : (
                    <>
                      <Circle className="w-3.5 h-3.5" /> Mark Handled
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
