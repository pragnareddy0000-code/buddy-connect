"use client";

import { useActionState, useRef, useState } from "react";
import { updateEventAction } from "@/actions/events";
import { toISTDateTimeLocalValue } from "@/lib/date";
import type { Event } from "@/db/schema";
import { AlertCircle, ImagePlus } from "lucide-react";

export function EventEditForm({ event }: { event: Event }) {
  const [state, formAction, isPending] = useActionState(updateEventAction, null);
  const [posterUrl, setPosterUrl] = useState(event.posterUrl || "");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setUploadError(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("image", file);
      const res = await fetch("/api/events/upload-image", {
        method: "POST",
        body: fd,
        credentials: "same-origin",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setPosterUrl(data.url);
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <form
      action={formAction}
      className="bg-[#132242] border border-[#3B82F6]/30 rounded-2xl p-6 space-y-5 max-w-3xl"
    >
      <input type="hidden" name="id" value={event.id} />
      <input type="hidden" name="posterUrl" value={posterUrl} />

      {state?.error && (
        <div className="p-3.5 bg-red-950/60 border border-red-500/40 rounded-xl text-xs text-red-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}

      <div>
        <label className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5">
          Activity Title *
        </label>
        <input
          type="text"
          name="title"
          required
          defaultValue={event.title}
          className="w-full px-3.5 py-2.5 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] focus:outline-none focus:border-[#FB923C]"
        />
      </div>

      <div>
        <label className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5">
          Description *
        </label>
        <textarea
          name="description"
          required
          rows={3}
          defaultValue={event.description}
          className="w-full px-3.5 py-2.5 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] focus:outline-none focus:border-[#FB923C]"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5">
            Venue *
          </label>
          <input
            type="text"
            name="venue"
            required
            defaultValue={event.venue}
            className="w-full px-3.5 py-2.5 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] focus:outline-none focus:border-[#FB923C]"
          />
        </div>
        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5">
            Display Order
          </label>
          <input
            type="number"
            name="sortOrder"
            defaultValue={event.sortOrder}
            className="w-full px-3.5 py-2.5 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] focus:outline-none focus:border-[#FB923C]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5">
            Directions
          </label>
          <input
            type="text"
            name="directions"
            defaultValue={event.directions || ""}
            className="w-full px-3.5 py-2.5 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] focus:outline-none focus:border-[#FB923C]"
          />
        </div>
        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5">
            Accessibility Information
          </label>
          <input
            type="text"
            name="accessibilityInfo"
            defaultValue={event.accessibilityInfo || ""}
            className="w-full px-3.5 py-2.5 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] focus:outline-none focus:border-[#FB923C]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5">
            Registration Opens (IST) *
          </label>
          <input
            type="datetime-local"
            name="registrationOpen"
            required
            defaultValue={toISTDateTimeLocalValue(event.registrationOpen)}
            className="w-full px-3.5 py-2.5 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] focus:outline-none focus:border-[#FB923C]"
          />
        </div>
        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5">
            Registration Closes (IST) *
          </label>
          <input
            type="datetime-local"
            name="registrationClose"
            required
            defaultValue={toISTDateTimeLocalValue(event.registrationClose)}
            className="w-full px-3.5 py-2.5 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] focus:outline-none focus:border-[#FB923C]"
          />
        </div>
      </div>

      <div className="space-y-3 p-4 rounded-xl bg-[#0B162C] border border-[#3B82F6]/25">
        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5">
            Speaker Details (only shown publicly when approved)
          </label>
          <input
            type="text"
            name="speakerInfo"
            defaultValue={event.speakerInfo || ""}
            className="w-full px-3.5 py-2.5 bg-[#132242] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] focus:outline-none focus:border-[#FB923C]"
          />
        </div>
        <label className="flex items-center gap-2 text-xs text-[#F8FAFF]/80 cursor-pointer">
          <input
            type="checkbox"
            name="speakerApproved"
            defaultChecked={event.speakerApproved}
            className="rounded border-[#3B82F6]/40 accent-[#FB923C]"
          />
          Approve speaker details for public display
        </label>
      </div>

      <div>
        <label className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5">
          Remote Meeting Link (kept inside registered student dashboard)
        </label>
        <input
          type="url"
          name="remoteMeetingUrl"
          defaultValue={event.remoteMeetingUrl || ""}
          placeholder="https://meet.example.com/..."
          className="w-full px-3.5 py-2.5 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] focus:outline-none focus:border-[#FB923C]"
        />
      </div>

      <div>
        <label className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5">
          Poster Image
        </label>
        <div
          onClick={() => fileRef.current?.click()}
          className="cursor-pointer border-2 border-dashed border-[#3B82F6]/35 hover:border-[#FB923C] rounded-xl p-4 text-center text-xs text-[#F8FAFF]/65"
        >
          <ImagePlus className="w-5 h-5 mx-auto mb-1 text-[#FB923C]" />
          {uploading
            ? "Uploading..."
            : posterUrl
            ? "Poster uploaded — click to replace"
            : "Click to upload JPG/PNG/WebP (max 5 MB)"}
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
          }}
        />
        {uploadError && <p className="text-xs text-red-400 mt-1">{uploadError}</p>}
      </div>

      <button
        type="submit"
        disabled={isPending || uploading}
        className="min-h-[44px] px-6 py-2.5 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 font-bold text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50 transition-colors"
      >
        {isPending ? "Saving..." : "Save Activity Updates"}
      </button>
    </form>
  );
}
