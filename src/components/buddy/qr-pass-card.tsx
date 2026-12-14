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
          ? "bg-slate-900 border-slate-800"
          : "bg-slate-900/50 border-slate-800/60 opacity-75"
      }`}
    >
      <div className="flex flex-col md:flex-row justify-between gap-6">
        {/* Left Details */}
        <div className="space-y-3 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase ${
                isConfirmed
                  ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                  : "bg-red-950 text-red-300 border border-red-500/30"
              }`}
            >
              {registration.status}
            </span>
            <span className="font-mono text-xs text-sky-300 bg-slate-950 px-2.5 py-0.5 rounded border border-slate-800">
              {registration.registrationCode}
            </span>
            {registration.checkedInAt && (
              <span className="inline-flex items-center gap-1 text-xs text-emerald-400 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Checked in at {formatISTTime(registration.checkedInAt)}
              </span>
            )}
          </div>

          <h3 className="font-serif text-2xl font-bold text-white">
            {registration.event.title}
          </h3>

          <div className="space-y-1.5 text-xs text-slate-300">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-sky-400 shrink-0" />
              <span>{registration.event.venue}</span>
            </div>
            {registration.event.directions && (
              <div className="flex items-start gap-2 text-slate-400">
                <Compass className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                <span>{registration.event.directions}</span>
              </div>
            )}
            {registration.schedules.map((s) => (
              <div key={s.id} className="flex items-center gap-2 text-sky-300">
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
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-500/15 border border-sky-400/30 text-sky-300 text-xs font-semibold hover:bg-sky-500/25"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Join Remote Session Link
              </a>
            </div>
          )}

          {/* Coordinators */}
          {registration.coordinators.length > 0 && (
            <div className="pt-2 border-t border-slate-800 space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-sky-400" /> Coordinators &amp; Duties
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {registration.coordinators.map((c, idx) => (
                  <div
                    key={`${c.slot}-${idx}`}
                    className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs"
                  >
                    <div className="font-semibold text-white">{c.name}</div>
                    <div className="text-[11px] text-slate-400">{c.duty}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right QR Pass */}
        {isConfirmed && (
          <div className="flex flex-col items-center justify-center p-4 rounded-xl bg-slate-950 border border-slate-800 shrink-0 min-w-[200px] space-y-2">
            {qrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrDataUrl}
                alt={`Entry QR Pass for ${registration.event.title}`}
                className="w-40 h-40 rounded-lg bg-white p-1"
              />
            ) : (
              <div className="w-40 h-40 bg-slate-900 rounded-lg flex items-center justify-center text-xs text-slate-500">
                Generating QR...
              </div>
            )}
            <span className="text-[11px] font-mono text-slate-400">
              {registration.registrationCode}
            </span>
            <span className="text-[10px] text-slate-500 text-center">
              Show this pass at the activity desk
            </span>
          </div>
        )}
      </div>

      {/* Cancellation Footer */}
      {isConfirmed && !registration.checkedInAt && (
        <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-slate-400">
            Plans changed? Cancelling releases your seat immediately and invalidates this pass.
          </span>
          <button
            type="button"
            disabled={cancelling}
            onClick={handleCancel}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-red-950/60 hover:bg-red-900/60 border border-red-500/30 text-red-300 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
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
