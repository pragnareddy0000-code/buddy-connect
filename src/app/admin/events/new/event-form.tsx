"use client";

import { useActionState, useRef, useState } from "react";
import { createEventAction } from "@/actions/events";
import Image from "next/image";
import { AlertCircle, ImagePlus, MapPin, Clock } from "lucide-react";

export function EventCreateForm() {
  const [state, formAction, isPending] = useActionState(createEventAction, null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [venue, setVenue] = useState("");
  const [posterUrl, setPosterUrl] = useState("");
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
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
      <form
        action={formAction}
        className="lg:col-span-2 bg-[#1A1512] border border-[#D4A72C]/30 rounded-2xl p-6 space-y-5"
      >
        {state?.error && (
          <div className="p-3.5 bg-red-950/60 border border-red-500/40 rounded-xl text-xs text-red-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{state.error}</span>
          </div>
        )}

        <input type="hidden" name="posterUrl" value={posterUrl} />

        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-[#E5BE45] block mb-1.5">
            Activity Title *
          </label>
          <input
            type="text"
            name="title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Student Networking"
            className="w-full px-3.5 py-2.5 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-sm text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
          />
        </div>

        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-[#E5BE45] block mb-1.5">
            Description *
          </label>
          <textarea
            name="description"
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what participants will do..."
            className="w-full px-3.5 py-2.5 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-sm text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-[#E5BE45] block mb-1.5">
              Venue *
            </label>
            <input
              type="text"
              name="venue"
              required
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="e.g. Main Auditorium"
              className="w-full px-3.5 py-2.5 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-sm text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
            />
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-[#E5BE45] block mb-1.5">
              Display Order
            </label>
            <input
              type="number"
              name="sortOrder"
              defaultValue={10}
              className="w-full px-3.5 py-2.5 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-sm text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-[#E5BE45] block mb-1.5">
              Directions
            </label>
            <input
              type="text"
              name="directions"
              placeholder="How students reach this room"
              className="w-full px-3.5 py-2.5 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-sm text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
            />
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-[#E5BE45] block mb-1.5">
              Accessibility Info
            </label>
            <input
              type="text"
              name="accessibilityInfo"
              placeholder="Step-free access, seating, captions..."
              className="w-full px-3.5 py-2.5 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-sm text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-[#E5BE45] block mb-1.5">
              Registration Opens (IST) *
            </label>
            <input
              type="datetime-local"
              name="registrationOpen"
              required
              className="w-full px-3.5 py-2.5 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-sm text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-[#E5BE45] block mb-1.5">
              Registration Closes (IST) *
            </label>
            <input
              type="datetime-local"
              name="registrationClose"
              required
              className="w-full px-3.5 py-2.5 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-sm text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-[#E5BE45] block mb-1.5">
              Initial Session Start (IST)
            </label>
            <input
              type="datetime-local"
              name="startTime"
              className="w-full px-3.5 py-2.5 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-sm text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-[#E5BE45] block mb-1.5">
              Initial Session End (IST)
            </label>
            <input
              type="datetime-local"
              name="endTime"
              className="w-full px-3.5 py-2.5 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-sm text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-[#E5BE45] block mb-1.5">
            Remote Meeting Link (visible only to registered students)
          </label>
          <input
            type="url"
            name="remoteMeetingUrl"
            placeholder="https://meet.example.com/..."
            className="w-full px-3.5 py-2.5 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-sm text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
          />
        </div>

        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-[#E5BE45] block mb-1.5">
            Activity Poster (optional)
          </label>
          <div
            onClick={() => fileRef.current?.click()}
            className="cursor-pointer border-2 border-dashed border-[#D4A72C]/35 hover:border-[#E5BE45] rounded-xl p-4 text-center text-xs text-[#FFF9EF]/65"
          >
            <ImagePlus className="w-6 h-6 mx-auto mb-1 text-[#E5BE45]" />
            {uploading ? "Uploading poster..." : "Click to upload JPG/PNG/WebP (max 5 MB)"}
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
          className="w-full min-h-[48px] py-3 rounded-full bg-[#9E1B23] hover:bg-[#6E1018] text-[#FFF9EF] border border-[#E5BE45]/40 font-bold text-sm uppercase tracking-widest cursor-pointer disabled:opacity-50 transition-colors"
        >
          {isPending ? "Saving Draft..." : "Save Activity Draft"}
        </button>
      </form>

      {/* Mobile Card Live Preview */}
      <div className="space-y-3">
        <span className="text-xs font-bold uppercase tracking-wider text-[#E5BE45] block">
          Mobile Card Preview
        </span>
        <div className="w-full max-w-[340px] rounded-2xl border border-[#D4A72C]/30 bg-[#1A1512] overflow-hidden shadow-xl">
          <div className="relative h-40 bg-[#111111]">
            {posterUrl ? (
              <Image
                src={posterUrl}
                alt="Poster preview"
                fill
                unoptimized
                className="object-cover"
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-[#9E1B23]/40 via-[#1A1512] to-[#111111]" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#111111] via-[#111111]/60 to-transparent" />
            <div className="absolute bottom-3 left-4 right-4">
              <h3 className="font-serif text-lg font-bold text-[#FFF9EF] leading-tight">
                {title || "Activity Title"}
              </h3>
            </div>
          </div>
          <div className="p-4 space-y-2">
            <p className="text-xs text-[#FFF9EF]/80 line-clamp-3">
              {description || "Activity description preview appears here."}
            </p>
            <div className="text-[11px] text-[#FFF9EF]/65 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#E5BE45]" />
              <span>{venue || "Venue TBA"}</span>
            </div>
            <div className="text-[11px] text-[#FFF9EF]/65 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#E5BE45]" />
              <span>IST schedule slot</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
