"use client";

import { useState, useActionState } from "react";
import { submitEventMediaAction, submitGameResultAction } from "@/actions/content";
import { updateEventAction } from "@/actions/events";
import type { Event } from "@/db/schema";

export function CoordinatorSubmissions({
  event,
  isFacultyOrAdmin,
}: {
  event: Event;
  isFacultyOrAdmin: boolean;
}) {
  const [mediaState, mediaAction, mediaPending] = useActionState(
    submitEventMediaAction,
    null
  );
  const [resState, resAction, resPending] = useActionState(
    submitGameResultAction,
    null
  );
  const [evState, evAction, evPending] = useActionState(
    updateEventAction,
    null
  );

  const [objectKey, setObjectKey] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function handleFile(file: File) {
    setUploadError(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("eventId", event.id);
      fd.append("file", file);
      const res = await fetch("/api/media/upload", {
        method: "POST",
        body: fd,
        credentials: "same-origin",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setObjectKey(data.objectKey);
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Media Submission (Student & Faculty Coordinators) */}
      <form
        action={mediaAction}
        className="p-6 rounded-2xl bg-[#1A1512] border border-[#D4A72C]/30 space-y-4"
      >
        <input type="hidden" name="eventId" value={event.id} />
        <input type="hidden" name="objectKey" value={objectKey} />
        <div>
          <h2 className="font-serif text-xl font-bold text-[#FFF9EF]">
            Submit Event Media
          </h2>
        </div>

        <input
          type="text"
          name="title"
          required
          placeholder="Caption / media title"
          className="w-full px-3.5 py-2.5 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-xs text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
        />

        <select
          name="mediaType"
          className="w-full px-3.5 py-2.5 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-xs text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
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
            if (f) handleFile(f);
          }}
          className="w-full text-xs text-[#FFF9EF]/80"
        />

        <label className="flex items-center gap-2 text-xs text-[#FFF9EF]/80 cursor-pointer">
          <input type="checkbox" name="consentConfirmed" required className="accent-[#E5BE45]" />
          I confirm featured students gave consent for publication
        </label>

        {uploadError && <p className="text-xs text-red-300">{uploadError}</p>}
        {mediaState?.error && <p className="text-xs text-red-300">{mediaState.error}</p>}
        {mediaState?.success && (
          <p className="text-xs text-emerald-300">{mediaState.message}</p>
        )}

        <button
          type="submit"
          disabled={mediaPending || uploading || !objectKey}
          className="min-h-[42px] px-5 py-2 rounded-full bg-[#9E1B23] hover:bg-[#6E1018] text-[#FFF9EF] border border-[#E5BE45]/40 font-bold text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50"
        >
          {uploading ? "Uploading..." : mediaPending ? "Submitting..." : "Submit for Approval"}
        </button>
      </form>

      {/* Faculty Coordinator Content & Game Result Tools */}
      {isFacultyOrAdmin && (
        <div className="space-y-6">
          <form
            action={evAction}
            className="p-6 rounded-2xl bg-[#1A1512] border border-[#D4A72C]/30 space-y-3"
          >
            <input type="hidden" name="id" value={event.id} />
            <input type="hidden" name="title" value={event.title} />
            <input type="hidden" name="venue" value={event.venue} />
            <h2 className="font-serif text-xl font-bold text-[#FFF9EF]">
              Approve Event Content (Faculty)
            </h2>
            <textarea
              name="description"
              rows={2}
              defaultValue={event.description}
              className="w-full px-3 py-2 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-xs text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
            />
            <input
              type="text"
              name="accessibilityInfo"
              defaultValue={event.accessibilityInfo || ""}
              placeholder="Accessibility notes"
              className="w-full px-3 py-2 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-xs text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
            />
            <input
              type="text"
              name="speakerInfo"
              defaultValue={event.speakerInfo || ""}
              placeholder="Speaker details"
              className="w-full px-3 py-2 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-xs text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
            />
            <label className="flex items-center gap-2 text-xs text-[#FFF9EF]/80 cursor-pointer">
              <input
                type="checkbox"
                name="speakerApproved"
                defaultChecked={event.speakerApproved}
                className="accent-[#E5BE45]"
              />
              Approve speaker details for public page
            </label>
            {evState?.error && <p className="text-xs text-red-300">{evState.error}</p>}
            {evState?.success && (
              <p className="text-xs text-emerald-300">Event content updated.</p>
            )}
            <button
              type="submit"
              disabled={evPending}
              className="min-h-[40px] px-5 py-2 rounded-full bg-[#111111] border border-[#D4A72C]/35 hover:border-[#E5BE45] text-[#FFF9EF] font-semibold text-xs cursor-pointer"
            >
              {evPending ? "Saving..." : "Save Content"}
            </button>
          </form>

          <form
            action={resAction}
            className="p-6 rounded-2xl bg-[#1A1512] border border-[#D4A72C]/30 space-y-3"
          >
            <input type="hidden" name="eventId" value={event.id} />
            <h2 className="font-serif text-xl font-bold text-[#FFF9EF]">
              Submit Optional Game Result
            </h2>
            <input
              type="text"
              name="teamOrLabel"
              required
              placeholder="Team / Buddy pair label"
              className="w-full px-3 py-2 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-xs text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                name="position"
                min={1}
                defaultValue={1}
                required
                className="px-3 py-2 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-xs text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
              />
              <input
                type="text"
                name="score"
                placeholder="Score (optional)"
                className="px-3 py-2 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-xs text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
              />
            </div>
            {resState?.error && <p className="text-xs text-red-300">{resState.error}</p>}
            {resState?.success && (
              <p className="text-xs text-emerald-300">{resState.message}</p>
            )}
            <button
              type="submit"
              disabled={resPending}
              className="min-h-[40px] px-5 py-2 rounded-full bg-[#9E1B23] hover:bg-[#6E1018] text-[#FFF9EF] border border-[#E5BE45]/40 font-bold text-xs cursor-pointer"
            >
              {resPending ? "Submitting..." : "Submit Result"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
