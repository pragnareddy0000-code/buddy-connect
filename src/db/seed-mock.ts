import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { db, pool } from "./index";
import {
  programSettings,
  profiles,
  events,
  eventCoordinators,
  drawSeries,
  achievements,
  results,
  certificates,
} from "./schema";
import { eq, inArray, like, sql } from "drizzle-orm";

async function cleanupPreviousMockData() {
  // 1. Remove mock draw series (cascades to draws, draw_candidates, draw_results)
  await db
    .delete(drawSeries)
    .where(
      inArray(drawSeries.title, [
        "Program-Wide Distant-Traveller Draw (>= 150 km)",
        "Student Networking Checked-In Draw (>= 100 km)",
      ])
    );

  // 2. Remove mock achievements, game results, and mock certificates
  await db.delete(achievements);
  await db.delete(results);
  await db
    .delete(certificates)
    .where(like(certificates.verificationCode, "BC26-CERT-MOCK%"));

  // 3. Revert the 4 baseline events back to DRAFT & clear mock coordinator assignments
  //    (Leaves "student-networking" and its real coordinators untouched)
  const draftSlugs = [
    "campus-tour",
    "international-tech-expert-session",
    "study-abroad",
    "fun-activities",
  ];
  const draftEvents = await db
    .select({ id: events.id, slug: events.slug })
    .from(events)
    .where(inArray(events.slug, draftSlugs));

  if (draftEvents.length > 0) {
    await db
      .delete(eventCoordinators)
      .where(
        inArray(
          eventCoordinators.eventId,
          draftEvents.map((e) => e.id)
        )
      );

    for (const ev of draftEvents) {
      await db
        .update(events)
        .set({
          status: "DRAFT",
          registrationClose: new Date("2026-12-25T23:59:00+05:30"),
          ...(ev.slug === "international-tech-expert-session"
            ? {
                speakerInfo:
                  "Speaker details will be published once confirmed by the faculty coordinator.",
                speakerApproved: false,
              }
            : {}),
          updatedAt: new Date(),
        })
        .where(eq(events.id, ev.id));
    }
  }

  // 4. Delete all previous mock profiles & neon_auth users
  //    (Cascades to mock registrations, attendance, travel_origins, event_coordinators)
  await db.delete(profiles).where(like(profiles.email, "%@buddyconnect.test"));
  await db.execute(
    sql`DELETE FROM neon_auth."user" WHERE lower(email) LIKE '%@buddyconnect.test'`
  );

  // 5. Restore baseline program_settings
  await db
    .update(programSettings)
    .set({
      campusName: "Host Campus",
      campusAddress:
        "Update campus address and coordinates in Admin Settings before opening the distance draw.",
      campusConfirmed: false,
      certificatesEnabled: false,
      updatedAt: new Date(),
    })
    .where(eq(programSettings.id, "default"));
}

async function ensureCoordinator(input: {
  name: string;
  email: string;
  role: "FACULTY_COORDINATOR" | "STUDENT_COORDINATOR";
  institution: string;
  department: string;
  year: string;
}) {
  const normalizedEmail = input.email.toLowerCase().trim();

  const [existing] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.email, normalizedEmail))
    .limit(1);

  if (existing) {
    return existing;
  }

  const existingAuthRes = await db.execute(
    sql`SELECT id FROM neon_auth."user" WHERE lower(email) = ${normalizedEmail} LIMIT 1`
  );

  let authUserId: string;
  if (existingAuthRes.rows.length > 0) {
    authUserId = String((existingAuthRes.rows[0] as { id: string }).id);
  } else {
    const insertedAuth = await db.execute(
      sql`INSERT INTO neon_auth."user" (name, email, "emailVerified")
          VALUES (${input.name}, ${normalizedEmail}, true)
          RETURNING id`
    );
    authUserId = String((insertedAuth.rows[0] as { id: string }).id);
  }

  const [created] = await db
    .insert(profiles)
    .values({
      userId: authUserId,
      name: input.name,
      email: normalizedEmail,
      institution: input.institution,
      department: input.department,
      year: input.year,
      role: input.role,
      isActive: true,
    })
    .returning();

  return created;
}

async function main() {
  console.log("Removing previous mock data...");
  await cleanupPreviousMockData();

  console.log("Seeding 20 mock coordinator members...");
  const mockCoordinators: Array<{
    name: string;
    email: string;
    role: "FACULTY_COORDINATOR" | "STUDENT_COORDINATOR";
    institution: string;
    department: string;
    year: string;
  }> = [
    // 8 Faculty Coordinators
    {
      name: "Dr. Ananya Sharma",
      email: "coord.faculty.01@buddyconnect.test",
      role: "FACULTY_COORDINATOR",
      institution: "Host Institute of Technology",
      department: "Computer Science & Engineering",
      year: "Faculty",
    },
    {
      name: "Prof. Rajeshwar Rao",
      email: "coord.faculty.02@buddyconnect.test",
      role: "FACULTY_COORDINATOR",
      institution: "Host Institute of Technology",
      department: "Electronics & Communication",
      year: "Faculty",
    },
    {
      name: "Dr. Kavitha Subramanian",
      email: "coord.faculty.03@buddyconnect.test",
      role: "FACULTY_COORDINATOR",
      institution: "Host Institute of Technology",
      department: "Artificial Intelligence & Data Science",
      year: "Faculty",
    },
    {
      name: "Prof. Suresh Babu N",
      email: "coord.faculty.04@buddyconnect.test",
      role: "FACULTY_COORDINATOR",
      institution: "Host Institute of Technology",
      department: "Mechanical Engineering",
      year: "Faculty",
    },
    {
      name: "Dr. Deepika Kulkarni",
      email: "coord.faculty.05@buddyconnect.test",
      role: "FACULTY_COORDINATOR",
      institution: "Host Institute of Technology",
      department: "Information Technology",
      year: "Faculty",
    },
    {
      name: "Prof. Venkat Narayana",
      email: "coord.faculty.06@buddyconnect.test",
      role: "FACULTY_COORDINATOR",
      institution: "Host Institute of Technology",
      department: "Electrical & Electronics",
      year: "Faculty",
    },
    {
      name: "Dr. Meenakshi Iyer",
      email: "coord.faculty.07@buddyconnect.test",
      role: "FACULTY_COORDINATOR",
      institution: "Host Institute of Technology",
      department: "Humanities & Student Affairs",
      year: "Faculty",
    },
    {
      name: "Prof. Arvind Deshpande",
      email: "coord.faculty.08@buddyconnect.test",
      role: "FACULTY_COORDINATOR",
      institution: "Host Institute of Technology",
      department: "Civil Engineering",
      year: "Faculty",
    },

    // 12 Student Coordinators
    {
      name: "Rohan Verma",
      email: "coord.student.01@buddyconnect.test",
      role: "STUDENT_COORDINATOR",
      institution: "Host Institute of Technology",
      department: "Computer Science & Engineering",
      year: "4th Year",
    },
    {
      name: "Sneha Reddy",
      email: "coord.student.02@buddyconnect.test",
      role: "STUDENT_COORDINATOR",
      institution: "Host Institute of Technology",
      department: "Electronics & Communication",
      year: "3rd Year",
    },
    {
      name: "Aditya Narayan",
      email: "coord.student.03@buddyconnect.test",
      role: "STUDENT_COORDINATOR",
      institution: "Host Institute of Technology",
      department: "CSE (AI & ML)",
      year: "4th Year",
    },
    {
      name: "Harika Chowdary",
      email: "coord.student.04@buddyconnect.test",
      role: "STUDENT_COORDINATOR",
      institution: "Host Institute of Technology",
      department: "Information Technology",
      year: "3rd Year",
    },
    {
      name: "Vikramaditya Singh",
      email: "coord.student.05@buddyconnect.test",
      role: "STUDENT_COORDINATOR",
      institution: "Host Institute of Technology",
      department: "Mechanical Engineering",
      year: "4th Year",
    },
    {
      name: "Nandini Menon",
      email: "coord.student.06@buddyconnect.test",
      role: "STUDENT_COORDINATOR",
      institution: "Host Institute of Technology",
      department: "Computer Science & Engineering",
      year: "2nd Year",
    },
    {
      name: "Sai Kiran Teja",
      email: "coord.student.07@buddyconnect.test",
      role: "STUDENT_COORDINATOR",
      institution: "Host Institute of Technology",
      department: "Electrical & Electronics",
      year: "3rd Year",
    },
    {
      name: "Anusha Patel",
      email: "coord.student.08@buddyconnect.test",
      role: "STUDENT_COORDINATOR",
      institution: "Host Institute of Technology",
      department: "Data Science",
      year: "4th Year",
    },
    {
      name: "Karthikeya Varma",
      email: "coord.student.09@buddyconnect.test",
      role: "STUDENT_COORDINATOR",
      institution: "Host Institute of Technology",
      department: "Civil Engineering",
      year: "3rd Year",
    },
    {
      name: "Poojitha Goud",
      email: "coord.student.10@buddyconnect.test",
      role: "STUDENT_COORDINATOR",
      institution: "Host Institute of Technology",
      department: "Electronics & Communication",
      year: "2nd Year",
    },
    {
      name: "Siddharth Nair",
      email: "coord.student.11@buddyconnect.test",
      role: "STUDENT_COORDINATOR",
      institution: "Host Institute of Technology",
      department: "Computer Science & Engineering",
      year: "3rd Year",
    },
    {
      name: "Bhavana Sri",
      email: "coord.student.12@buddyconnect.test",
      role: "STUDENT_COORDINATOR",
      institution: "Host Institute of Technology",
      department: "Information Technology",
      year: "4th Year",
    },
  ];

  for (const coord of mockCoordinators) {
    await ensureCoordinator(coord);
  }

  console.log("Cleanup complete and 20 mock coordinators seeded!");
}

main()
  .catch((err) => {
    console.error("Coordinator seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
  });
