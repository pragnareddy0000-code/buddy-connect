"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { cancelRegistrationAction } from "@/actions/registrations";
import { formatISTDateTime, formatISTTime } from "@/lib/date";
import {
  MapPin,
  Clock,
  CheckCircle2,
  ExternalLink,
  XCircle,
  Users,
  Compass,
} from "lucide-react";

interface QrPassCardProps {
  registration: {
    id: string;
    registrationCode: string;
    status: "CONFIRMED" | "CANCELLED";
    qrToken: string | null;
    checkedInAt: Date | null;
    certificateCode: string | null;
    event: {
      slug: string;
      title: string;
      venue: string;
      directions: string | null;
      accessibilityInfo: string | null;
      remoteMeetingUrl: string | null;
    };
    schedules: Array<{
      id: string;
      venue: string;
      startTime: Date;
      endTime: Date;
      sessionLabel: string | null;
    }>;
    coordinators: Array<{
      slot: string;
      name: string;
      duty: string;
    }>;
  };
}

export function QrPassCard({ registration }: QrPassCardProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const isConfirmed = registration.status === "CONFIRMED";

  useEffect(() => {
    let active = true;
    if (!isConfirmed || !registration.qrToken) {
      return () => {
        active = false;
      };
    }
    QRCode.toDataURL(registration.qrToken, {
      errorCorrectionLevel: "M",
      margin: 2,
      width: 240,
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, [isConfirmed, registration.qrToken]);

  async function handleCancel() {
    setCancelError(null);
    setCancelling(true);
    try {
      const res = await cancelRegistrationAction(registration.id);
      if (res.error) setCancelError(res.error);
    } finally {
      setCancelling(false);
    }
  }

  return (
    <div
      className={`rounded-2xl border p-5 sm:p-6 space-y-5 ${
        isConfirmed
          ? "bg-[#132242] border-[#3B82F6]/30"
          : "bg-[#132242]/50 border-[#3B82F6]/15 opacity-75"
      }`}
    >
      <div className="flex flex-col md:flex-row justify-between gap-6">
        {/* Left Details */}
        <div className="space-y-3 flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase ${
                isConfirmed
                  ? "bg-emerald-950/60 text-emerald-300 border border-emerald-500/40"
                  : "bg-red-950 text-red-300 border border-red-500/30"
              }`}
            >
              {registration.status}
            </span>
            <span className="font-mono text-xs text-[#FB923C] bg-[#0B162C] px-2.5 py-0.5 rounded border border-[#3B82F6]/30">
              {registration.registrationCode}
            </span>
            {registration.checkedInAt && (
              <span className="inline-flex items-center gap-1 text-xs text-emerald-400 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Checked in at {formatISTTime(registration.checkedInAt)}
              </span>
            )}
          </div>

          <h3 className="font-serif text-2xl font-bold text-[#F8FAFF]">
            {registration.event.title}
          </h3>

          <div className="space-y-1.5 text-xs text-[#F8FAFF]/80">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#FB923C] shrink-0" />
              <span>{registration.event.venue}</span>
            </div>
            {registration.event.directions && (
              <div className="flex items-start gap-2 text-[#F8FAFF]/65">
                <Compass className="w-4 h-4 text-[#FB923C] shrink-0 mt-0.5" />
                <span>{registration.event.directions}</span>
              </div>
            )}
            {registration.schedules.map((s) => (
              <div key={s.id} className="flex items-center gap-2 text-[#FB923C]">
                <Clock className="w-4 h-4 shrink-0" />
                <span>
                  {formatISTDateTime(s.startTime)} – {formatISTTime(s.endTime)}
                </span>
              </div>
            ))}
          </div>

          {/* Remote Meeting Link (only when CONFIRMED) */}
          {isConfirmed && registration.event.remoteMeetingUrl && (
            <div className="pt-1">
              <a
                href={registration.event.remoteMeetingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#2563EB]/25 border border-[#3B82F6]/45 text-[#93C5FD] text-xs font-semibold hover:bg-[#2563EB]/40"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Join Remote Session Link
              </a>
            </div>
          )}

          {/* Coordinators */}
          {registration.coordinators.length > 0 && (
            <div className="pt-2 border-t border-[#3B82F6]/20 space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#FB923C] flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#FB923C]" /> Coordinators &amp; Duties
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {registration.coordinators.map((c, idx) => (
                  <div
                    key={`${c.slot}-${idx}`}
                    className="p-2.5 rounded-xl bg-[#0B162C] border border-[#3B82F6]/25 text-xs"
                  >
                    <div className="font-semibold text-[#F8FAFF]">{c.name}</div>
                    <div className="text-[11px] text-[#F8FAFF]/60">{c.duty}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right QR Pass */}
        {isConfirmed && (
          <div className="flex flex-col items-center justify-center p-4 rounded-xl bg-[#0B162C] border border-[#3B82F6]/30 shrink-0 w-full md:w-auto md:min-w-[208px] space-y-2">
            {qrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrDataUrl}
                alt={`Entry QR Pass for ${registration.event.title}`}
                className="w-40 h-40 rounded-lg bg-white p-1"
              />
            ) : (
              <div className="w-40 h-40 bg-[#132242] rounded-lg flex items-center justify-center text-xs text-[#F8FAFF]/50">
                Generating QR...
              </div>
            )}
            <span className="text-[11px] font-mono text-[#FB923C]">
              {registration.registrationCode}
            </span>
            <span className="text-[10px] text-[#F8FAFF]/55 text-center">
              Show this pass at the activity desk
            </span>
          </div>
        )}
      </div>

      {/* Cancellation Footer */}
      {isConfirmed && !registration.checkedInAt && (
        <div className="pt-3 border-t border-[#3B82F6]/20 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-[#F8FAFF]/65">
            Plans changed? Cancelling invalidates this pass.
          </span>
          <button
            type="button"
            disabled={cancelling}
            onClick={handleCancel}
            className="min-h-[40px] px-4 py-2 rounded-full bg-red-950/60 hover:bg-red-900/60 border border-red-500/30 text-red-300 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <XCircle className="w-3.5 h-3.5" />
            {cancelling ? "Cancelling..." : "Cancel Registration"}
          </button>
        </div>
      )}

      {cancelError && (
        <p className="text-xs text-red-300">{cancelError}</p>
      )}
    </div>
  );
}
