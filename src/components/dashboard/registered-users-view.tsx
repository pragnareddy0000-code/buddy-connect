"use client";

import { useMemo, useState } from "react";
import type { RegisteredUserRecord } from "@/db/queries/dashboard";
import {
  filterRegisteredUsers,
  type RegisteredUsersFilterOption,
} from "@/lib/registered-users-filter";
import { formatISTDateTime } from "@/lib/date";
import {
  CheckCircle2,
  Clock,
  Download,
  Phone,
  Search,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";

export function RegisteredUsersView({
  users,
  exportPath,
}: {
  users: RegisteredUserRecord[];
  exportPath: string;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<RegisteredUsersFilterOption>("ALL");

  const filtered = useMemo(
    () => filterRegisteredUsers(users, query, filter),
    [users, query, filter]
  );

  const completedCount = useMemo(
    () => users.filter((u) => u.profileCompleted).length,
    [users]
  );
  const withFriendCount = useMemo(
    () => users.filter((u) => u.friend !== null).length,
    [users]
  );

  const exportUrl = useMemo(() => {
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (filter !== "ALL") params.set("filter", filter);
    const qs = params.toString();
    return qs ? `${exportPath}?${qs}` : exportPath;
  }, [exportPath, query, filter]);

  return (
    <div className="space-y-8">
      <div className="border-b border-[#3B82F6]/25 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.25em] text-[#FB923C]">
            Website Signups
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#F8FAFF] mt-1">
            Registered Users
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
          <span className="px-4 py-2 rounded-full bg-[#132242] border border-[#3B82F6]/35 text-xs font-bold uppercase tracking-wider text-[#FB923C]">
            Total Registered: {users.length}
          </span>
          <a
            href={exportUrl}
            className="min-h-[42px] px-5 py-2 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
          >
            <Download className="w-4 h-4" />
            Download Excel (.xlsx)
          </a>
        </div>
      </div>

      {/* Summary Counts */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-[#132242] border border-[#3B82F6]/25 border-l-2 border-l-[#3B82F6] space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#FB923C]">
              Registered Users
            </span>
            <Users className="w-4 h-4 text-[#60A5FA]" />
          </div>
          <div className="font-serif text-4xl font-bold text-[#F8FAFF]">
            {users.length}
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[#132242] border border-[#3B82F6]/25 border-l-2 border-l-emerald-400 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#FB923C]">
              Profiles Completed
            </span>
            <UserCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="font-serif text-4xl font-bold text-emerald-400">
            {completedCount}
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[#132242] border border-[#3B82F6]/25 border-l-2 border-l-[#FB923C] space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#FB923C]">
              With Friend Details
            </span>
            <UserPlus className="w-4 h-4 text-[#FB923C]" />
          </div>
          <div className="font-serif text-4xl font-bold text-[#FB923C]">
            {withFriendCount}
          </div>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="p-4 rounded-2xl bg-[#132242] border border-[#3B82F6]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#F8FAFF]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, email, phone, roll no, or friend..."
              aria-label="Search registered users"
              className="w-full pl-10 pr-3.5 py-2.5 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-xs text-[#F8FAFF] placeholder-[#F8FAFF]/40 focus:outline-none focus:border-[#FB923C]"
            />
          </div>

          <select
            value={filter}
            onChange={(e) =>
              setFilter(e.target.value as RegisteredUsersFilterOption)
            }
            aria-label="Filter registered users"
            className="px-3.5 py-2.5 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-xs text-[#F8FAFF] focus:outline-none focus:border-[#FB923C]"
          >
            <option value="ALL">All Registered Users</option>
            <option value="PROFILE_COMPLETE">Profile Completed</option>
            <option value="PROFILE_INCOMPLETE">Profile Incomplete</option>
            <option value="WITH_FRIEND">With Friend Details</option>
            <option value="NO_FRIEND">No Friend Details</option>
            <option value="WITH_ACTIVITIES">Registered for Activities</option>
          </select>
        </div>

        <span className="text-xs text-[#F8FAFF]/70 font-medium shrink-0">
          Showing {filtered.length} of {users.length} user
          {users.length === 1 ? "" : "s"}
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#132242] border border-[#3B82F6]/25 text-center space-y-2">
          <Users className="w-7 h-7 text-[#FB923C]/70 mx-auto" />
          <p className="text-sm font-semibold text-[#F8FAFF]">
            {users.length === 0
              ? "No users have registered on the website yet."
              : "No registered users match your current search or filter."}
          </p>
        </div>
      ) : (
        <>
          {/* Mobile & Tablet Cards */}
          <div className="lg:hidden space-y-4">
            {filtered.map((user, index) => {
              const confirmedActivities = user.activities.filter(
                (a) => a.status === "CONFIRMED"
              );
              return (
                <div
                  key={user.id}
                  className="p-5 rounded-2xl bg-[#132242] border border-[#3B82F6]/25 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-[11px] font-mono text-[#FB923C] font-bold">
                        #{index + 1}
                      </span>
                      <h2 className="font-serif text-lg font-bold text-[#F8FAFF] truncate">
                        {user.name}
                      </h2>
                      <p className="text-xs text-[#F8FAFF]/70 truncate">
                        {user.email}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 inline-flex items-center gap-1 ${
                        user.profileCompleted
                          ? "bg-emerald-950/60 border border-emerald-500/35 text-emerald-300"
                          : "bg-amber-950/60 border border-amber-500/35 text-amber-200"
                      }`}
                    >
                      {user.profileCompleted ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" /> Complete
                        </>
                      ) : (
                        <>
                          <Clock className="w-3 h-3" /> Incomplete
                        </>
                      )}
                    </span>
                  </div>

                  {/* Student Details */}
                  <div className="p-3.5 rounded-xl bg-[#0B162C] border border-[#3B82F6]/20 space-y-1.5 text-xs">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#60A5FA] block">
                      Student Details
                    </span>
                    <div className="text-[#F8FAFF]/85">
                      {user.institution || "Institution not added"}
                    </div>
                    <div className="text-[#F8FAFF]/65 flex flex-wrap gap-x-3 gap-y-1">
                      <span>{user.department || "Department —"}</span>
                      <span>•</span>
                      <span>{user.year || "Year —"}</span>
                    </div>
                    {user.phone && (
                      <div className="font-mono text-[#FB923C] inline-flex items-center gap-1 pt-0.5">
                        <Phone className="w-3 h-3" /> {user.phone}
                      </div>
                    )}
                    <div className="text-[11px] text-[#F8FAFF]/50 pt-0.5">
                      Joined: {formatISTDateTime(user.createdAt)}
                    </div>
                  </div>

                  {/* Friend Details */}
                  <div className="p-3.5 rounded-xl bg-[#0B162C] border border-[#3B82F6]/20 space-y-1.5 text-xs">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#FB923C] block">
                      Friend Studying in This Institution
                    </span>
                    {user.friend ? (
                      <>
                        <div className="font-semibold text-[#F8FAFF]">
                          {user.friend.friendName}
                        </div>
                        <div className="text-[#F8FAFF]/70 flex flex-wrap gap-x-3 gap-y-1">
                          <span>{user.friend.department}</span>
                          <span>•</span>
                          <span>{user.friend.year}</span>
                          {user.friend.rollOrEmail && (
                            <>
                              <span>•</span>
                              <span className="font-mono text-[#60A5FA]">
                                {user.friend.rollOrEmail}
                              </span>
                            </>
                          )}
                        </div>
                        {user.friend.phone && (
                          <div className="font-mono text-[#FB923C] inline-flex items-center gap-1 pt-0.5">
                            <Phone className="w-3 h-3" /> {user.friend.phone}
                          </div>
                        )}
                      </>
                    ) : (
                      <p className="text-[#F8FAFF]/50">No friend added yet</p>
                    )}
                  </div>

                  {/* Registered Activities */}
                  <div className="text-xs space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#60A5FA] block">
                      Activities Registered ({confirmedActivities.length})
                    </span>
                    {confirmedActivities.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {confirmedActivities.map((act) => (
                          <span
                            key={act.registrationId}
                            className="px-2.5 py-1 rounded-full bg-[#2563EB]/20 border border-[#3B82F6]/35 text-[11px] text-[#F8FAFF]"
                          >
                            {act.eventTitle}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-[#F8FAFF]/50">
                        Not registered in any activity yet
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden lg:block rounded-2xl bg-[#132242] border border-[#3B82F6]/25 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0B162C] border-b border-[#3B82F6]/25 text-[#FB923C] uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3.5 px-4 w-12">#</th>
                    <th className="py-3.5 px-4">Registered Student</th>
                    <th className="py-3.5 px-4">Academic &amp; Contact</th>
                    <th className="py-3.5 px-4">
                      Friend Studying in This Institution
                    </th>
                    <th className="py-3.5 px-4">Activities</th>
                    <th className="py-3.5 px-4">Joined (IST)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#3B82F6]/15">
                  {filtered.map((user, index) => {
                    const confirmedActivities = user.activities.filter(
                      (a) => a.status === "CONFIRMED"
                    );
                    return (
                      <tr
                        key={user.id}
                        className="hover:bg-[#0B162C]/45 align-top transition-colors"
                      >
                        <td className="py-3.5 px-4 font-mono text-[#FB923C] font-bold">
                          {index + 1}
                        </td>
                        <td className="py-3.5 px-4 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-sm text-[#F8FAFF]">
                              {user.name}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1 ${
                                user.profileCompleted
                                  ? "bg-emerald-950/60 border border-emerald-500/35 text-emerald-300"
                                  : "bg-amber-950/60 border border-amber-500/35 text-amber-200"
                              }`}
                            >
                              {user.profileCompleted ? (
                                <>
                                  <UserCheck className="w-2.5 h-2.5" /> Complete
                                </>
                              ) : (
                                "Incomplete"
                              )}
                            </span>
                          </div>
                          <div className="text-[#F8FAFF]/70">{user.email}</div>
                          {user.role !== "PARTICIPANT" && (
                            <span className="inline-block px-2 py-0.5 rounded bg-[#2563EB]/20 border border-[#3B82F6]/35 text-[10px] text-[#93C5FD]">
                              {user.role.replace(/_/g, " ")}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 space-y-1">
                          <div className="text-[#F8FAFF] font-medium">
                            {user.institution || (
                              <span className="text-[#F8FAFF]/45">
                                Institution not added
                              </span>
                            )}
                          </div>
                          <div className="text-[#F8FAFF]/70">
                            {user.department || "—"} • {user.year || "—"}
                          </div>
                          {user.phone ? (
                            <div className="font-mono text-[#FB923C] inline-flex items-center gap-1">
                              <Phone className="w-3 h-3" /> {user.phone}
                            </div>
                          ) : (
                            <div className="text-[#F8FAFF]/45">No phone</div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 space-y-1">
                          {user.friend ? (
                            <>
                              <div className="font-semibold text-[#F8FAFF]">
                                {user.friend.friendName}
                              </div>
                              <div className="text-[#F8FAFF]/75">
                                {user.friend.department} • {user.friend.year}
                              </div>
                              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                                {user.friend.rollOrEmail && (
                                  <span className="font-mono text-[#60A5FA]">
                                    {user.friend.rollOrEmail}
                                  </span>
                                )}
                                {user.friend.phone && (
                                  <span className="font-mono text-[#FB923C] inline-flex items-center gap-1">
                                    <Phone className="w-3 h-3" />{" "}
                                    {user.friend.phone}
                                  </span>
                                )}
                              </div>
                            </>
                          ) : (
                            <span className="text-[#F8FAFF]/45">
                              Not added yet
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          {confirmedActivities.length > 0 ? (
                            <div className="flex flex-col gap-1">
                              <span className="font-semibold text-emerald-300">
                                {confirmedActivities.length} Confirmed
                              </span>
                              <div className="flex flex-wrap gap-1">
                                {confirmedActivities.map((act) => (
                                  <span
                                    key={act.registrationId}
                                    className="px-2 py-0.5 rounded bg-[#0B162C] border border-[#3B82F6]/30 text-[10px] text-[#F8FAFF]/85"
                                  >
                                    {act.eventTitle}
                                  </span>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <span className="text-[#F8FAFF]/45">None yet</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-[#F8FAFF]/70 whitespace-nowrap">
                          {formatISTDateTime(user.createdAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
