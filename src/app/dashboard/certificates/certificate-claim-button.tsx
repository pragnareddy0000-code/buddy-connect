"use client";

import { useState } from "react";
import { issueAttendanceCertificateAction } from "@/actions/certificates";

export function CertificateClaimButton({
  registrationId,
}: {
  registrationId: string;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="space-y-2">
      <button
        type="button"
        disabled={loading}
        onClick={async () => {
          setError(null);
          setLoading(true);
          try {
            const res = await issueAttendanceCertificateAction(registrationId);
            if (res.error) setError(res.error);
          } finally {
            setLoading(false);
          }
        }}
        className="w-full min-h-[42px] px-4 py-2 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 font-bold text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50"
      >
        {loading ? "Generating..." : "Claim Verifiable Certificate"}
      </button>
      {error && <p className="text-xs text-red-300">{error}</p>}
    </div>
  );
}
