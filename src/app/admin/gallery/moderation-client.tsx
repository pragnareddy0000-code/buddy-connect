"use client";

import { useState, useActionState } from "react";
import {
  submitEventMediaAction,
  submitAchievementAction,
  submitGameResultAction,
  moderateContentAction,
} from "@/actions/content";
import { CheckCircle2, XCircle } from "lucide-react";

interface ModerationClientProps {
  events: Array<{ id: string; title: string }>;
  mediaItems: Array<{
    id: string;
    eventId: string;
    eventTitle: string;
    title: string;
    mediaType: string;
    consentConfirmed: boolean;
    status: "PENDING" | "APPROVED" | "REJECTED";
  }>;
  achievements: Array<{
    id: string;
    studentName: string;
    title: string;
    description: string;
    consentConfirmed: boolean;
    status: "PENDING" | "APPROVED" | "REJECTED";
  }>;
  results: Array<{
    id: string;
    eventTitle: string;
    teamOrLabel: string | null;
    position: number;
    score: string | null;
    status: "PENDING" | "APPROVED" | "REJECTED";
  }>;
}

export function ModerationClient({
  events,
  mediaItems,
  achievements,
  results,
}: ModerationClientProps) {
  const [mediaState, mediaAction, mediaPending] = useActionState(
    submitEventMediaAction,
    null
  );
  const [achState, achAction, achPending] = useActionState(
    submitAchievementAction,
    null
  );
  const [resState, resAction, resPending] = useActionState(
    submitGameResultAction,
    null
  );

  const [selectedEventId, setSelectedEventId] = useState(events[0]?.id || "");
  const [uploadedKey, setUploadedKey] = useState("");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  async function handleFileUpload(file: File) {
    if (!selectedEventId) {
      setUploadError("Select an activity first.");
      return;
    }
    setUploadError(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("eventId", selectedEventId);
      fd.append("file", file);
      const res = await fetch("/api/media/upload", {
        method: "POST",
        body: fd,
        credentials: "same-origin",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setUploadedKey(data.objectKey);
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Admin Create Forms */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <form
          action={mediaAction}
          className="p-5 rounded-2xl bg-[#1A1512] border border-[#D4A72C]/30 space-y-3"
        >
          <h2 className="font-serif text-lg font-bold text-[#FFF9EF]">Add Media</h2>
          <input type="hidden" name="objectKey" value={uploadedKey} />
          <select
            name="eventId"
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            required
            className="w-full px-3 py-2 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-xs text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
          >
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>
          <input
            type="text"
            name="title"
            required
            placeholder="Media title"
            className="w-full px-3 py-2 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-xs text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
          />
          <select
            name="mediaType"
            className="w-full px-3 py-2 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-xs text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
          >
            <option value="PHOTO">Photo</option>
            <option value="VIDEO">Video</option>
            <option value="POSTER">Poster</option>
          </select>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFileUpload(f);
            }}
            className="w-full text-xs text-[#FFF9EF]/75"
          />
          <input
            type="url"
            name="externalUrl"
            placeholder="Or approved URL (optional)"
            className="w-full px-3 py-2 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-xs text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
          />
          <label className="flex items-center gap-2 text-xs text-[#FFF9EF]/80">
            <input type="checkbox" name="consentConfirmed" required className="accent-[#E5BE45]" />
            Consent confirmed
          </label>
          {uploadError && <p className="text-xs text-red-300">{uploadError}</p>}
          {mediaState?.error && <p className="text-xs text-red-300">{mediaState.error}</p>}
          {mediaState?.success && <p className="text-xs text-emerald-300">{mediaState.message}</p>}
          <button
            type="submit"
            disabled={mediaPending || uploading}
            className="w-full py-2.5 rounded-full bg-[#9E1B23] hover:bg-[#6E1018] text-[#FFF9EF] border border-[#E5BE45]/40 font-bold text-xs uppercase tracking-wider cursor-pointer"
          >
            {uploading ? "Uploading..." : mediaPending ? "Saving..." : "Publish Media"}
          </button>
        </form>

        <form
          action={achAction}
          className="p-5 rounded-2xl bg-[#1A1512] border border-[#D4A72C]/30 space-y-3"
        >
          <h2 className="font-serif text-lg font-bold text-[#FFF9EF]">Add Achievement</h2>
          <select
            name="eventId"
            className="w-full px-3 py-2 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-xs text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
          >
            <option value="">General Program</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>
          <input
            type="text"
            name="studentName"
            required
            placeholder="Student name"
            className="w-full px-3 py-2 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-xs text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
          />
          <input
            type="text"
            name="title"
            required
            placeholder="Achievement title"
            className="w-full px-3 py-2 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-xs text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
          />
          <textarea
            name="description"
            required
            rows={2}
            placeholder="Brief description"
            className="w-full px-3 py-2 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-xs text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
          />
          <label className="flex items-center gap-2 text-xs text-[#FFF9EF]/80">
            <input type="checkbox" name="consentConfirmed" required className="accent-[#E5BE45]" />
            Consent confirmed
          </label>
          {achState?.error && <p className="text-xs text-red-300">{achState.error}</p>}
          {achState?.success && <p className="text-xs text-emerald-300">{achState.message}</p>}
          <button
            type="submit"
            disabled={achPending}
            className="w-full py-2.5 rounded-full bg-[#9E1B23] hover:bg-[#6E1018] text-[#FFF9EF] border border-[#E5BE45]/40 font-bold text-xs uppercase tracking-wider cursor-pointer"
          >
            {achPending ? "Saving..." : "Publish Achievement"}
          </button>
        </form>

        <form
          action={resAction}
          className="p-5 rounded-2xl bg-[#1A1512] border border-[#D4A72C]/30 space-y-3"
        >
          <h2 className="font-serif text-lg font-bold text-[#FFF9EF]">Add Game Result</h2>
          <select
            name="eventId"
            required
            className="w-full px-3 py-2 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-xs text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
          >
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>
          <input
            type="text"
            name="teamOrLabel"
            required
            placeholder="Buddy pair / Team label"
            className="w-full px-3 py-2 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-xs text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
          />
          <input
            type="number"
            name="position"
            min={1}
            defaultValue={1}
            required
            placeholder="Position"
            className="w-full px-3 py-2 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-xs text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
          />
          <input
            type="text"
            name="score"
            placeholder="Score (optional)"
            className="w-full px-3 py-2 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-xs text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
          />
          {resState?.error && <p className="text-xs text-red-300">{resState.error}</p>}
          {resState?.success && <p className="text-xs text-emerald-300">{resState.message}</p>}
          <button
            type="submit"
            disabled={resPending}
            className="w-full py-2.5 rounded-full bg-[#9E1B23] hover:bg-[#6E1018] text-[#FFF9EF] border border-[#E5BE45]/40 font-bold text-xs uppercase tracking-wider cursor-pointer"
          >
            {resPending ? "Saving..." : "Publish Game Result"}
          </button>
        </form>
      </div>

      {/* Moderation Queue */}
      <div className="p-6 rounded-2xl bg-[#1A1512] border border-[#D4A72C]/30 space-y-5">
        <h2 className="font-serif text-xl font-bold text-[#FFF9EF]">
          Moderation &amp; Approval Queue
        </h2>

        <div className="space-y-2">
          {mediaItems.map((m) => (
            <div
              key={m.id}
              className="p-3.5 rounded-xl bg-[#111111] border border-[#D4A72C]/20 flex flex-wrap items-center justify-between gap-3 text-xs"
            >
              <div>
                <span className="text-[#E5BE45] font-semibold mr-2">
                  MEDIA ({m.mediaType})
                </span>
                <strong className="text-[#FFF9EF]">{m.title}</strong> • {m.eventTitle} •{" "}
                <span className="text-[#FFF9EF]/60">{m.status}</span>
                {!m.consentConfirmed && (
                  <span className="ml-2 text-red-300">No consent</span>
                )}
              </div>
              <div className="flex gap-2">
                <a
                  href={`/api/media/${m.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded bg-[#1E1815] border border-[#D4A72C]/25 text-[#FFF9EF]"
                >
                  Preview
                </a>
                <button
                  type="button"
                  onClick={() => moderateContentAction("media", m.id, "APPROVED")}
                  className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 inline-flex items-center gap-1 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                </button>
                <button
                  type="button"
                  onClick={() => moderateContentAction("media", m.id, "REJECTED")}
                  className="px-2.5 py-1 rounded bg-red-500/20 text-red-300 inline-flex items-center gap-1 cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" /> Reject
                </button>
              </div>
            </div>
          ))}

          {achievements.map((a) => (
            <div
              key={a.id}
              className="p-3.5 rounded-xl bg-[#111111] border border-[#D4A72C]/20 flex flex-wrap items-center justify-between gap-3 text-xs"
            >
              <div>
                <span className="text-[#E5BE45] font-semibold mr-2">ACHIEVEMENT</span>
                <strong className="text-[#FFF9EF]">{a.title}</strong> ({a.studentName}) •{" "}
                <span className="text-[#FFF9EF]/60">{a.status}</span>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => moderateContentAction("achievement", a.id, "APPROVED")}
                  className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 cursor-pointer"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => moderateContentAction("achievement", a.id, "REJECTED")}
                  className="px-2.5 py-1 rounded bg-red-500/20 text-red-300 cursor-pointer"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}

          {results.map((r) => (
            <div
              key={r.id}
              className="p-3.5 rounded-xl bg-[#111111] border border-[#D4A72C]/20 flex flex-wrap items-center justify-between gap-3 text-xs"
            >
              <div>
                <span className="text-[#E5BE45] font-semibold mr-2">GAME RESULT</span>
                <strong className="text-[#FFF9EF]">
                  #{r.position} {r.teamOrLabel}
                </strong>{" "}
                • {r.eventTitle} • <span className="text-[#FFF9EF]/60">{r.status}</span>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => moderateContentAction("result", r.id, "APPROVED")}
                  className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 cursor-pointer"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => moderateContentAction("result", r.id, "REJECTED")}
                  className="px-2.5 py-1 rounded bg-red-500/20 text-red-300 cursor-pointer"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}

          {mediaItems.length === 0 &&
            achievements.length === 0 &&
            results.length === 0 && (
              <p className="text-xs text-[#FFF9EF]/60">No items submitted yet.</p>
            )}
        </div>
      </div>
    </div>
  );
}
