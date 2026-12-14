import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { db, pool } from "./index";
import {
  events,
  schedules,
  localities,
  programSettings,
} from "./schema";
import { normalizeLocalityText } from "../lib/geo";
import { eq } from "drizzle-orm";

async function seed() {
  console.log("Seeding Buddy Connect 2026 baseline data...");

  // 1. Default Program Settings (campus coords can be confirmed by Admin)
  await db
    .insert(programSettings)
    .values({
      id: "default",
      programName: "Buddy Connect 2026",
      campusName: "Host Campus",
      campusAddress: "Update campus address and coordinates in Admin Settings before opening the distance draw.",
      campusDirections: "Enter via Main Gate, proceed to Central Auditorium Welcome Desk.",
      campusLat: 14.1652,
      campusLng: 77.8117,
      campusConfirmed: false,
      certificatesEnabled: false,
    })
    .onConflictDoNothing();

  // 2. Five Seed Activities (saved as DRAFT so admin confirms coordinators, dates, venues & capacities before publishing)
  const seedEvents = [
    {
      slug: "student-networking",
      title: "Student Networking",
      description:
        "Meet a buddy through interest groups and short guided introductions so new and visiting students connect right away.",
      venue: "Central Courtyard & Welcome Lounge",
      directions: "Ground floor courtyard next to the Main Reception Desk.",
      accessibilityInfo: "Step-free ground-level access, seating available, quiet corner provided.",
      capacity: 120,
      registrationOpen: new Date("2026-12-01T09:00:00+05:30"),
      registrationClose: new Date("2026-12-25T23:59:00+05:30"),
      status: "DRAFT" as const,
      sortOrder: 1,
      start: new Date("2026-12-28T09:30:00+05:30"),
      end: new Date("2026-12-28T10:30:00+05:30"),
      sessionLabel: "Introductions & Buddy Pairing",
    },
    {
      slug: "campus-tour",
      title: "Campus Tour",
      description:
        "Guided small-group walk covering laboratories, library, innovation spaces, and student facilities with accessible route options.",
      venue: "Main Lawn Assembly Point",
      directions: "Meet outside Central Library portico; follow the blue Buddy Connect flags.",
      accessibilityInfo: "Elevator-accessible route available for all stops; rest benches along the route.",
      capacity: 100,
      registrationOpen: new Date("2026-12-01T09:00:00+05:30"),
      registrationClose: new Date("2026-12-25T23:59:00+05:30"),
      status: "DRAFT" as const,
      sortOrder: 2,
      start: new Date("2026-12-28T10:45:00+05:30"),
      end: new Date("2026-12-28T11:45:00+05:30"),
      sessionLabel: "Guided Group Campus Tour",
    },
    {
      slug: "international-tech-expert-session",
      title: "International Tech Expert Session",
      description:
        "Interactive guest talk, live technology demonstration, and open Q&A with an international industry expert.",
      venue: "Main Auditorium",
      directions: "Academic Block A, 1st Floor Auditorium (lifts and stairs at North entrance).",
      accessibilityInfo: "Wheelchair seating in front rows, live captions on screen, assisted listening.",
      capacity: 180,
      speakerInfo: "Speaker details will be published once confirmed by the faculty coordinator.",
      speakerApproved: false,
      registrationOpen: new Date("2026-12-01T09:00:00+05:30"),
      registrationClose: new Date("2026-12-25T23:59:00+05:30"),
      status: "DRAFT" as const,
      sortOrder: 3,
      start: new Date("2026-12-28T12:00:00+05:30"),
      end: new Date("2026-12-28T13:15:00+05:30"),
      sessionLabel: "Keynote Demo & Q&A",
    },
    {
      slug: "study-abroad",
      title: "Study Abroad",
      description:
        "Explore international exchange programs, scholarship pathways, and practical application steps with advisers.",
      venue: "Seminar Hall 2",
      directions: "Academic Block B, Ground Floor, Room B-104.",
      accessibilityInfo: "Ground-floor room with wide aisles and digital handout QR links.",
      capacity: 120,
      registrationOpen: new Date("2026-12-01T09:00:00+05:30"),
      registrationClose: new Date("2026-12-25T23:59:00+05:30"),
      status: "DRAFT" as const,
      sortOrder: 4,
      start: new Date("2026-12-28T14:15:00+05:30"),
      end: new Date("2026-12-28T15:15:00+05:30"),
      sessionLabel: "Exchange & Scholarships Briefing",
    },
    {
      slug: "fun-activities",
      title: "Fun Activities",
      description:
        "Team games and a friendly buddy challenge to close the day with energy, collaboration, and optional game leaderboards.",
      venue: "Student Activity Grounds",
      directions: "Behind the Student Center; shaded seating nearby.",
      accessibilityInfo: "Inclusive non-strenuous challenge options available for all participants.",
      capacity: 120,
      registrationOpen: new Date("2026-12-01T09:00:00+05:30"),
      registrationClose: new Date("2026-12-25T23:59:00+05:30"),
      status: "DRAFT" as const,
      sortOrder: 5,
      start: new Date("2026-12-28T15:30:00+05:30"),
      end: new Date("2026-12-28T17:00:00+05:30"),
      sessionLabel: "Team Games & Buddy Challenge",
    },
  ];

  for (const item of seedEvents) {
    const [existing] = await db
      .select()
      .from(events)
      .where(eq(events.slug, item.slug))
      .limit(1);

    if (!existing) {
      const [inserted] = await db
        .insert(events)
        .values({
          slug: item.slug,
          title: item.title,
          description: item.description,
          venue: item.venue,
          directions: item.directions,
          accessibilityInfo: item.accessibilityInfo,
          capacity: item.capacity,
          speakerInfo: item.speakerInfo,
          speakerApproved: item.speakerApproved ?? false,
          registrationOpen: item.registrationOpen,
          registrationClose: item.registrationClose,
          status: item.status,
          sortOrder: item.sortOrder,
        })
        .returning();

      await db.insert(schedules).values({
        eventId: inserted.id,
        venue: item.venue,
        startTime: item.start,
        endTime: item.end,
        sessionLabel: item.sessionLabel,
      });
    }
  }

  // 3. Starter Reviewed Localities (reference centres for travel origin matching)
  const existingLocalities = await db.select().from(localities).limit(1);
  if (existingLocalities.length === 0) {
    const starterLocalities = [
      { name: "Puttaparthi", state: "Andhra Pradesh", pinCode: "515134", latitude: 14.1652, longitude: 77.8117 },
      { name: "Anantapur", state: "Andhra Pradesh", pinCode: "515001", latitude: 14.6819, longitude: 77.6006 },
      { name: "Dharmavaram", state: "Andhra Pradesh", pinCode: "515671", latitude: 14.4139, longitude: 77.7204 },
      { name: "Hindupur", state: "Andhra Pradesh", pinCode: "515201", latitude: 13.8292, longitude: 77.4914 },
      { name: "Kadapa", state: "Andhra Pradesh", pinCode: "516001", latitude: 14.4673, longitude: 78.8242 },
      { name: "Kurnool", state: "Andhra Pradesh", pinCode: "518001", latitude: 15.8281, longitude: 78.0373 },
      { name: "Tirupati", state: "Andhra Pradesh", pinCode: "517501", latitude: 13.6288, longitude: 79.4192 },
      { name: "Vijayawada", state: "Andhra Pradesh", pinCode: "520001", latitude: 16.5062, longitude: 80.6480 },
      { name: "Visakhapatnam", state: "Andhra Pradesh", pinCode: "530001", latitude: 17.6868, longitude: 83.2185 },
      { name: "Bengaluru", state: "Karnataka", pinCode: "560001", latitude: 12.9716, longitude: 77.5946 },
      { name: "Hyderabad", state: "Telangana", pinCode: "500001", latitude: 17.3850, longitude: 78.4867 },
      { name: "Chennai", state: "Tamil Nadu", pinCode: "600001", latitude: 13.0827, longitude: 80.2707 },
    ];

    await db.insert(localities).values(
      starterLocalities.map((loc) => ({
        name: loc.name,
        normalizedName: normalizeLocalityText(loc.name),
        state: loc.state,
        pinCode: loc.pinCode,
        latitude: loc.latitude,
        longitude: loc.longitude,
        source: "seed-locality-centre",
        isReviewed: true,
      }))
    );
  }

  console.log("Buddy Connect 2026 seed complete.");
}

seed()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
  });
