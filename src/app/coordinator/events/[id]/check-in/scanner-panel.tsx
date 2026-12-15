"use client";

import { useState, useEffect, useRef } from "react";
import {
  checkInByTokenAction,
  checkInByRegistrationIdAction,
  type CheckInResult,
} from "@/actions/attendance";
import { formatISTTime } from "@/lib/date";
import { Camera, Search, CheckCircle2, AlertCircle, StopCircle } from "lucide-react";

interface RosterEntry {
  registrationId: string;
  registrationCode: string;
  name: string;
  institution: string | null;
  checkedInAt: string | null;
}

export function ScannerPanel({
  eventId,
  roster,
}: {
  eventId: string;
  roster: RosterEntry[];
}) {
  const [tokenInput, setTokenInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [result, setResult] = useState<CheckInResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const scannerRef = useRef<{ stop: () => Promise<void> } | null>(null);
  const lastScanRef = useRef<string>("");

  async function processScan(value: string) {
    if (!value.trim() || busy) return;
    setBusy(true);
    try {
      const res = await checkInByTokenAction(eventId, value);
      setResult(res);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    let mounted = true;
    async function startCamera() {
      if (!cameraOn) return;
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (!mounted) return;
        const instance = new Html5Qrcode("buddy-qr-reader");
        scannerRef.current = instance;
        await instance.start(
          { facingMode: "environment" },
          { fps: 8, qrbox: { width: 220, height: 220 } },
          async (decodedText) => {
            if (decodedText === lastScanRef.current) return;
            lastScanRef.current = decodedText;
            await processScan(decodedText);
            setTimeout(() => {
              lastScanRef.current = "";
            }, 2500);
          },
          () => {}
        );
      } catch {
        setResult({
          error: "Camera unavailable. Use the pass code / manual roster lookup below.",
        });
        setCameraOn(false);
      }
    }

    startCamera();

    return () => {
      mounted = false;
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => null);
        scannerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraOn, eventId]);

  const filteredRoster = roster.filter((r) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      r.name.toLowerCase().includes(q) ||
      r.registrationCode.toLowerCase().includes(q) ||
      (r.institution || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Live Feedback Banner */}
      {result && (
        <div
          className={`p-4 rounded-2xl border text-sm flex items-start gap-3 ${
            result.error
              ? "bg-red-950/60 border-red-500/40 text-red-200"
              : result.alreadyCheckedIn
              ? "bg-amber-950/60 border-amber-500/40 text-amber-100"
              : "bg-emerald-950/60 border-emerald-500/40 text-emerald-100"
          }`}
        >
          {result.error ? (
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          )}
          <div className="space-y-1">
            {result.error ? (
              <div className="font-semibold">{result.error}</div>
            ) : (
              <>
                <div className="font-bold">
                  {result.alreadyCheckedIn
                    ? "Already Checked In (First scan kept)"
                    : "Check-In Confirmed"}
                </div>
                <div className="text-xs">
                  {result.participantName} ({result.registrationCode})
                  {result.institution ? ` • ${result.institution}` : ""}
                  {result.checkedInAt ? ` • Checked in at ${formatISTTime(result.checkedInAt)}` : ""}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Camera & Manual Token/Code Entry */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 rounded-2xl bg-[#132242] border border-[#3B82F6]/30 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-bold text-[#F8FAFF]">Camera Scanner</h2>
            {!cameraOn ? (
              <button
                type="button"
                onClick={() => setCameraOn(true)}
                className="min-h-[40px] px-4 py-2 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Camera className="w-4 h-4" /> Start Camera
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setCameraOn(false)}
                className="min-h-[40px] px-4 py-2 rounded-full bg-red-950 border border-red-500/40 text-red-300 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <StopCircle className="w-4 h-4" /> Stop Camera
              </button>
            )}
          </div>
          <div
            id="buddy-qr-reader"
            className="w-full min-h-[220px] rounded-xl bg-[#0B162C] border border-[#3B82F6]/25 overflow-hidden flex items-center justify-center text-xs text-[#F8FAFF]/50"
          >
            {!cameraOn && "Click Start Camera to scan student QR passes."}
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[#132242] border border-[#3B82F6]/30 space-y-4">
          <h2 className="font-serif text-xl font-bold text-[#F8FAFF]">
            Manual Pass Code / Token Entry
          </h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              processScan(tokenInput);
            }}
            className="flex flex-col sm:flex-row gap-2.5"
          >
            <input
              type="text"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="BC26-XXXXXX or opaque QR token"
              className="flex-1 min-w-0 px-3.5 py-2.5 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] font-mono focus:outline-none focus:border-[#FB923C]"
            />
            <button
              type="submit"
              disabled={busy}
              className="min-h-[44px] px-5 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 font-bold text-xs cursor-pointer disabled:opacity-50 shrink-0"
            >
              Verify &amp; Check In
            </button>
          </form>
        </div>
      </div>

      {/* Manual Roster Lookup */}
      <div className="p-5 rounded-2xl bg-[#132242] border border-[#3B82F6]/30 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-serif text-xl font-bold text-[#F8FAFF]">
            Manual Roster Check-In ({roster.length})
          </h2>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#FB923C] absolute left-3 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name or pass code..."
              className="w-full pl-9 pr-3 py-2 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-xs text-[#F8FAFF] focus:outline-none focus:border-[#FB923C]"
            />
          </div>
        </div>

        <div className="space-y-2">
          {filteredRoster.map((entry) => (
            <div
              key={entry.registrationId}
              className="p-3.5 rounded-xl bg-[#0B162C] border border-[#3B82F6]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-[#FB923C]">
                    {entry.registrationCode}
                  </span>
                  <strong className="text-sm text-[#F8FAFF]">{entry.name}</strong>
                </div>
                <div className="text-xs text-[#F8FAFF]/60">
                  {entry.institution || "Institution not set"}
                </div>
              </div>

              {entry.checkedInAt ? (
                <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400 font-semibold">
                  <CheckCircle2 className="w-4 h-4" />
                  Checked in at {formatISTTime(entry.checkedInAt)}
                </span>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      const res = await checkInByRegistrationIdAction(
                        eventId,
                        entry.registrationId
                      );
                      setResult(res);
                    } finally {
                      setBusy(false);
                    }
                  }}
                  className="min-h-[40px] px-4 py-2 rounded-full bg-emerald-500 hover:bg-emerald-400 text-[#0B162C] font-bold text-xs cursor-pointer disabled:opacity-50"
                >
                  Check In
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
