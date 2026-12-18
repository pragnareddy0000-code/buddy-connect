"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { updateProfileAction } from "@/actions/auth";
import {
  addInstitutionFriendAction,
  deleteInstitutionFriendAction,
} from "@/actions/friends";
import { arePhonesSame } from "@/lib/validations/profile";
import { REGISTRATIONS_COMING_SOON } from "@/config/site";
import type { InstitutionFriend, Profile } from "@/db/schema";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Phone,
  Trash2,
  Users,
} from "lucide-react";

interface ProfileFormsProps {
  user: Profile;
  friend: InstitutionFriend | null;
}

export function ProfileForms({ user, friend }: ProfileFormsProps) {
  const hasSavedStudentDetails = Boolean(
    user.institution?.trim() &&
      user.department?.trim() &&
      user.year?.trim() &&
      user.phone?.trim()
  );

  const [removing, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);

  // Controlled drafts keep typed values intact if server validation returns an error
  const [studentNameDraft, setStudentNameDraft] = useState(user.name);
  const [studentPhoneDraft, setStudentPhoneDraft] = useState(user.phone || "");
  const [studentInstitutionDraft, setStudentInstitutionDraft] = useState(
    user.institution || ""
  );
  const [studentDeptDraft, setStudentDeptDraft] = useState(user.department || "");
  const [studentYearDraft, setStudentYearDraft] = useState(user.year || "");

  const [friendNameDraft, setFriendNameDraft] = useState(friend?.friendName || "");
  const [friendPhoneDraft, setFriendPhoneDraft] = useState(friend?.phone || "");
  const [friendDeptDraft, setFriendDeptDraft] = useState(friend?.department || "");
  const [friendYearDraft, setFriendYearDraft] = useState(friend?.year || "");
  const [friendRollDraft, setFriendRollDraft] = useState(friend?.rollOrEmail || "");

  const [profileState, profileAction, profilePending] = useActionState(
    updateProfileAction,
    null
  );

  const [friendState, friendAction, friendPending] = useActionState(
    addInstitutionFriendAction,
    null
  );

  const activeStudentPhone = hasSavedStudentDetails
    ? user.phone || ""
    : studentPhoneDraft;
  const isStudentPhoneSameAsFriend = Boolean(
    friend?.phone && arePhonesSame(studentPhoneDraft, friend.phone)
  );
  const isFriendPhoneSameAsStudent = arePhonesSame(
    friendPhoneDraft,
    activeStudentPhone
  );

  function resetFriendDrafts(target: InstitutionFriend | null) {
    setFriendNameDraft(target?.friendName || "");
    setFriendPhoneDraft(target?.phone || "");
    setFriendDeptDraft(target?.department || "");
    setFriendYearDraft(target?.year || "");
    setFriendRollDraft(target?.rollOrEmail || "");
  }

  async function handleRemoveFriend() {
    if (!friend) return;
    setRemoveError(null);
    setRemoving(true);
    try {
      const res = await deleteInstitutionFriendAction(friend.id);
      if (res.error) {
        setRemoveError(res.error);
      } else {
        resetFriendDrafts(null);
      }
    } finally {
      setRemoving(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* 1. Student Details */}
      <section className="p-6 rounded-2xl bg-[#132242] border border-[#3B82F6]/30 space-y-5">
        <h2 className="font-serif text-2xl font-bold text-[#F8FAFF]">
          Student Details
        </h2>

        {profileState?.error && (
          <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{profileState.error}</span>
          </div>
        )}
        {profileState?.success && (
          <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-xs text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{profileState.message}</span>
          </div>
        )}

        {!hasSavedStudentDetails ? (
          <form action={profileAction} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  name="name"
                  required
                  minLength={2}
                  maxLength={120}
                  value={studentNameDraft}
                  onChange={(e) => setStudentNameDraft(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] focus:outline-none focus:border-[#FB923C]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-[#F8FAFF]/60 block mb-1.5">
                  Email (Verified Login)
                </label>
                <input
                  type="email"
                  disabled
                  value={user.email}
                  className="w-full px-3.5 py-2.5 bg-[#0B162C]/60 border border-[#3B82F6]/15 rounded-xl text-sm text-[#F8FAFF]/55"
                />
              </div>
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  name="phone"
                  required
                  inputMode="tel"
                  minLength={10}
                  maxLength={18}
                  value={studentPhoneDraft}
                  onChange={(e) => setStudentPhoneDraft(e.target.value)}
                  placeholder="9876543210"
                  className="w-full px-3.5 py-2.5 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] placeholder-[#F8FAFF]/40 focus:outline-none focus:border-[#FB923C]"
                />
                {isStudentPhoneSameAsFriend && (
                  <p className="text-[11px] text-red-400 mt-1">
                    Your phone number cannot match your friend&apos;s phone number.
                  </p>
                )}
              </div>
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5">
                  Institution *
                </label>
                <input
                  type="text"
                  name="institution"
                  required
                  minLength={2}
                  maxLength={180}
                  value={studentInstitutionDraft}
                  onChange={(e) => setStudentInstitutionDraft(e.target.value)}
                  placeholder="Sanskrithi School of Engineering"
                  className="w-full px-3.5 py-2.5 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] placeholder-[#F8FAFF]/40 focus:outline-none focus:border-[#FB923C]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5">
                  Department *
                </label>
                <input
                  type="text"
                  name="department"
                  required
                  minLength={2}
                  maxLength={100}
                  value={studentDeptDraft}
                  onChange={(e) => setStudentDeptDraft(e.target.value)}
                  placeholder="CSE / ECE / BBA"
                  className="w-full px-3.5 py-2.5 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] placeholder-[#F8FAFF]/40 focus:outline-none focus:border-[#FB923C]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5">
                  Year of Study *
                </label>
                <input
                  type="text"
                  name="year"
                  required
                  minLength={1}
                  maxLength={40}
                  value={studentYearDraft}
                  onChange={(e) => setStudentYearDraft(e.target.value)}
                  placeholder="1st Year / 2nd Year"
                  className="w-full px-3.5 py-2.5 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] placeholder-[#F8FAFF]/40 focus:outline-none focus:border-[#FB923C]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={profilePending || isStudentPhoneSameAsFriend}
              className="min-h-[44px] px-6 py-2.5 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 font-bold text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {profilePending ? "Saving..." : "Save Profile"}
            </button>
          </form>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="p-3.5 rounded-xl bg-[#0B162C] border border-[#3B82F6]/20">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#60A5FA] block">
                Full Name
              </span>
              <span className="text-sm font-semibold text-[#F8FAFF] mt-0.5 block">
                {user.name}
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-[#0B162C] border border-[#3B82F6]/20">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#60A5FA] block">
                Email
              </span>
              <span className="text-sm font-semibold text-[#F8FAFF]/80 mt-0.5 block truncate">
                {user.email}
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-[#0B162C] border border-[#3B82F6]/20">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#60A5FA] block">
                Phone Number
              </span>
              <span className="text-sm font-semibold font-mono text-[#FB923C] mt-0.5 block">
                {user.phone}
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-[#0B162C] border border-[#3B82F6]/20 sm:col-span-2 lg:col-span-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#60A5FA] block">
                Institution
              </span>
              <span className="text-sm font-semibold text-[#F8FAFF] mt-0.5 block">
                {user.institution}
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-[#0B162C] border border-[#3B82F6]/20">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#60A5FA] block">
                Department &amp; Year
              </span>
              <span className="text-sm font-semibold text-[#F8FAFF] mt-0.5 block">
                {user.department} • {user.year}
              </span>
            </div>
          </div>
        )}
      </section>

      {/* 2. Separate Details Bar: Friend Studying in This Institution (Max 1) */}
      <section className="p-6 rounded-2xl bg-[#132242] border border-[#3B82F6]/30 space-y-5">
        <div className="flex items-center gap-2.5">
          <Users className="w-5 h-5 text-[#FB923C] shrink-0" />
          <h2 className="font-serif text-2xl font-bold text-[#F8FAFF]">
            Friend Studying in This Institution
          </h2>
        </div>

        {removeError && (
          <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{removeError}</span>
          </div>
        )}

        {friend ? (
          <div className="p-4 rounded-xl bg-[#0B162C] border border-[#3B82F6]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="font-serif text-lg font-bold text-[#F8FAFF] truncate">
                {friend.friendName}
              </div>
              <div className="text-xs text-[#F8FAFF]/70 flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="text-[#60A5FA] font-semibold">
                  {friend.department}
                </span>
                <span>{friend.year}</span>
                {friend.rollOrEmail && (
                  <span className="font-mono text-[#FB923C]">
                    {friend.rollOrEmail}
                  </span>
                )}
                {friend.phone && (
                  <span className="inline-flex items-center gap-1 font-mono text-[#F8FAFF]/85">
                    <Phone className="w-3 h-3 text-[#60A5FA]" />
                    {friend.phone}
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleRemoveFriend}
              disabled={removing}
              className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-red-950/60 hover:bg-red-900/60 border border-red-500/30 text-red-300 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors self-start sm:self-center shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {removing ? "Removing..." : "Remove"}
            </button>
          </div>
        ) : (
          <form action={friendAction} className="space-y-4">
            {friendState?.error && (
              <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{friendState.error}</span>
              </div>
            )}
            {friendState?.success && (
              <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-xs text-emerald-200 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{friendState.message}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5">
                  Friend Name *
                </label>
                <input
                  type="text"
                  name="friendName"
                  required
                  minLength={2}
                  maxLength={120}
                  value={friendNameDraft}
                  onChange={(e) => setFriendNameDraft(e.target.value)}
                  placeholder="Rahul Kumar"
                  className="w-full px-3.5 py-2.5 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] placeholder-[#F8FAFF]/40 focus:outline-none focus:border-[#FB923C]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  name="phone"
                  required
                  inputMode="tel"
                  minLength={10}
                  maxLength={18}
                  value={friendPhoneDraft}
                  onChange={(e) => setFriendPhoneDraft(e.target.value)}
                  placeholder="9876543211"
                  className="w-full px-3.5 py-2.5 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] placeholder-[#F8FAFF]/40 focus:outline-none focus:border-[#FB923C]"
                />
                {isFriendPhoneSameAsStudent && (
                  <p className="text-[11px] text-red-400 mt-1">
                    Friend&apos;s phone number cannot be the same as your phone number.
                  </p>
                )}
              </div>
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5">
                  Department *
                </label>
                <input
                  type="text"
                  name="department"
                  required
                  minLength={2}
                  maxLength={100}
                  value={friendDeptDraft}
                  onChange={(e) => setFriendDeptDraft(e.target.value)}
                  placeholder="CSE / ECE / BBA"
                  className="w-full px-3.5 py-2.5 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] placeholder-[#F8FAFF]/40 focus:outline-none focus:border-[#FB923C]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5">
                  Year of Study *
                </label>
                <input
                  type="text"
                  name="year"
                  required
                  minLength={1}
                  maxLength={40}
                  value={friendYearDraft}
                  onChange={(e) => setFriendYearDraft(e.target.value)}
                  placeholder="1st Year / 2nd Year"
                  className="w-full px-3.5 py-2.5 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] placeholder-[#F8FAFF]/40 focus:outline-none focus:border-[#FB923C]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5">
                  Roll Number *
                </label>
                <input
                  type="text"
                  name="rollOrEmail"
                  required
                  minLength={3}
                  maxLength={40}
                  value={friendRollDraft}
                  onChange={(e) => setFriendRollDraft(e.target.value)}
                  placeholder="24XX1A0501"
                  className="w-full px-3.5 py-2.5 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] placeholder-[#F8FAFF]/40 focus:outline-none focus:border-[#FB923C]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={friendPending || isFriendPhoneSameAsStudent}
              className="min-h-[44px] px-6 py-2.5 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 font-bold text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {friendPending ? "Saving..." : "Save Friends Profile"}
            </button>
          </form>
        )}
      </section>

      {/* Next Step Navigation */}
      <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
        <Link
          href={REGISTRATIONS_COMING_SOON ? "/dashboard" : "/register"}
          className="w-full sm:w-auto min-h-[46px] px-6 py-3 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 font-bold text-xs uppercase tracking-widest inline-flex items-center justify-center gap-2 transition-colors"
        >
          {REGISTRATIONS_COMING_SOON
            ? "Continue to My Buddy Connect"
            : "Continue to Register Activities"}{" "}
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
