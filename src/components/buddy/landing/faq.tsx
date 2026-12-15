"use client";

import { useState } from "react";
import { Plus, Minus } from "lucide-react";

const faqs = [
  {
    q: "WHO IS BUDDY CONNECT 2026 FOR?",
    a: "Buddy Connect 2026 welcomes Sanskrithi School of Engineering students across all departments to meet peers beyond their classroom, collaborate in team activities, and explore global learning opportunities.",
  },
  {
    q: "HOW DO I REGISTER FOR ACTIVITIES?",
    a: "Sign in with your student account, open Register Activities, and choose the sessions you would like to attend. Your digital QR passes are generated immediately in My Buddy Connect.",
  },
  {
    q: "DO I HAVE TO PAY ANY REGISTRATION FEE?",
    a: "No! Registration for Buddy Connect 2026 activities is completely free for all eligible students.",
  },
  {
    q: "WHERE DO I FIND MY QR PASS AND EVENT TIMINGS?",
    a: "Every registered activity appears in your My Passes page with an instant QR entry pass, venue details, and the full event schedule.",
  },
];

export function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div id="faq" className="mt-20">
      <div className="mb-10">
        <p className="text-[11px] font-bold tracking-[0.35em] uppercase text-[#60A5FA] mb-3">
          GOT QUESTIONS?
        </p>
        <h3 className="font-serif text-3xl sm:text-5xl font-bold text-[#F8FAFF]">
          FREQUENTLY ASKED
          <br />
          <span className="text-[#FB923C]">QUESTIONS</span>
        </h3>
      </div>

      <div className="divide-y divide-[#3B82F6]/25 border-t border-b border-[#3B82F6]/25">
        {faqs.map((faq, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={faq.q} className="py-6">
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="w-full flex items-center justify-between text-left gap-4 group cursor-pointer"
              >
                <span className="text-sm sm:text-base font-bold tracking-[0.12em] uppercase text-[#F8FAFF] group-hover:text-[#FB923C] transition-colors">
                  {faq.q}
                </span>
                <span className="w-8 h-8 rounded-full border border-[#3B82F6]/40 flex items-center justify-center shrink-0 text-[#FB923C] group-hover:bg-[#EA580C] group-hover:border-[#EA580C] group-hover:text-[#F8FAFF] transition-colors">
                  {isOpen ? (
                    <Minus className="w-4 h-4" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                </span>
              </button>

              {isOpen && (
                <div className="mt-4 pr-10 text-sm text-[#F8FAFF]/75 leading-relaxed font-light">
                  {faq.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
