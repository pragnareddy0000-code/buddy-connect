# Buddy Connect 2026
## Website and program implementation plan

**Goal** — Help students meet peers, explore campus and learn about international opportunities. Students can use any valid email address, register for free and see where to go next.

### 1. Changes to the uploaded Aroha 2K26 plan

| Original design | Buddy Connect decision |
|---|---|
| Festival catalogue and team entries | Start with five activities. Give each student an individual registration so attendance and draws count people once. |
| Fee, UTR, screenshot and manual approval | Remove checkout, payment settings, receipt uploads, payment storage, financial exports and review queues. Confirm available seats immediately. |
| Generic event managers | Assign exactly one faculty coordinator and one or two student coordinators per published activity. |
| Competition results | Keep optional game results separate from the distance-based random draw. |
| QR entry, schedules and certificates | Retain check-in and schedules. Make attendance certificates optional. |
| Earlier phase completion markers | Treat this as a new build checklist. The supplied plan does not establish what is deployed. |

Use a fresh Buddy Connect database schema. If reusing an existing app, inventory its dependencies first. Remove old payment routes, validation, secrets and UI from this deployment. Preserve historical Aroha records separately.

### 2. Program and staffing

Each row becomes an editable event with a description, date, start and end time, venue, capacity, poster, accessibility information and coordinator list. The following duties are proposed. Organizers supply actual names and times.

| Activity | What participants do | Faculty coordinator | Student coordinator 1 | Optional student coordinator 2 |
|---|---|---|---|---|
| Student Networking | Meet a buddy through interest groups and short introductions | Guide group formation | Welcome and pair students | Facilitate introductions |
| Campus Tour | Visit labs, library and student facilities | Approve route and accessible alternatives | Lead groups | Check headcounts at stops |
| International Tech Expert Session | Join a guest talk, demo and Q&A | Confirm speaker, topic and backup arrangements | Host the session | Collect questions and manage AV |
| Study Abroad | Explore exchange programs, scholarships and application steps | Review resources and invite advisers | Moderate questions | Share approved resources |
| Fun Activities | Join team games and a buddy challenge | Approve rules and supervise | Run games | Track scores and support teams |

**Proposed running order** — Start with introductions, tour campus in groups, reconvene for the expert talk, break for lunch with buddies, then hold Study Abroad and games. Publish confirmed speaker details only after approval. Keep remote meeting links inside the registered student dashboard.

### 3. Student experience

1. On the home page, show the five activity cards, schedule, venue directions and a prominent **Register free** button. Use a mobile layout with large tap targets and readable text over posters.
2. Offer email sign-up, verification, sign-in, account recovery and sign-out. Accept personal, college and other valid email domains without an allowlist. Signing up always creates a participant account.
3. Collect full name, institution, department and year. Ask for travel origin separately only if the student wants to enter the distance draw. Explain how the town or PIN code will be used. Students can skip this and still register.
4. Let students select one or more published activities in one form. Display timing conflicts before submission. Show a separate result for each choice, including full or closed activities.
5. Check the registration window and capacity inside a database transaction. Lock the event row, check existing registration, then confirm and issue an opaque QR pass. Repeated requests return the existing pass. A full event offers no new pass.
6. Show registrations, coordinator names and duties, location, reminders, QR passes and cancellation in **My Buddy Connect**. Cancellation releases the seat and invalidates the pass. Send confirmation after the database commits. Email failure must leave the pass available online.

### 4. Admin and coordinator dashboards

| Page | Controls and permissions |
|---|---|
| Overview | Admin sees distinct students, event registrations, remaining seats, check-ins, missing coordinator assignments and unresolved origins. |
| Events and schedule | Admin drafts activities, assigns people, previews mobile cards, checks venue conflicts and publishes updates. Display times in India Standard Time. |
| Coordinators | Admin selects a faculty member and one or two students from approved accounts, adds duties and replaces coordinators. Show names, roles and duties publicly. Keep personal contacts private. |
| Participants | Admin filters by event and attendance, handles corrections and exports minimum necessary roster fields. Log exports. |
| My assigned events | Faculty can review their roster, manage attendance and approve event content. Student coordinators can check in participants and submit media for their own activities. |
| Random picker | Admin alone configures and runs draws, reviews eligibility and records replacements. |
| Gallery and achievements | Admin approves consented photos, videos, posters, student achievements and optional game results before publication. |
| Certificates | If enabled, issue one verifiable certificate per attended activity with a unique verification code. |

**Publication rule** — Allow incomplete drafts. Before publication, validate distinct people, approved roles, duties and counts. Lock the event during assignment changes. Replace coordinators atomically or return the event to draft. Apply the same check when disabling an assigned account. Enforce access in every server action, including direct requests.

### 5. Random picker for students travelling from distant places

**Proposed interpretation** — Distance determines who qualifies. Every eligible person has the same chance. A draw is independent of registration and does not remove anyone’s seat.

1. **Set the reference point.** Admin confirms the campus coordinates. Match the student's trip starting town, state and PIN code where available to a reviewed locality table. Use locality centres, never precise home addresses or live GPS.
2. **Calculate distance.** On the server, use the Haversine formula with Earth radius 6,371 km. Clearly label this as approximate straight-line distance. Compare the unrounded value against the inclusive minimum. Flag ambiguous origins for correction and show students their recorded locality before the cutoff.
3. **Configure the draw.** Choose program-wide or one event, a minimum distance in kilometres, selection count and cutoff. Optionally restrict to checked-in students for a live stage draw. Show the rule to participants before entries close.
4. **Preview eligibility.** Include verified, opted-in students with a confirmed registration in scope. Exclude cancellations, unresolved origins and previous selections in the same draw series. Deduplicate by participant ID across activities. Review suspected duplicate accounts privately because more than one email can belong to one person.
5. **Freeze and draw.** Show counts and exclusions before confirmation. Freeze the eligible IDs and criteria at cutoff. Recheck cancellations before drawing. Lock the draw series, then use Node crypto.randomInt for a partial Fisher–Yates shuffle without replacement. Save results in the same transaction. Repeated submissions with the same request ID return the saved result.
6. **Reveal and record.** Show selected names and registration codes on a projector-safe screen with no email, PIN code or distance. Use animation only to reveal the saved result. Log admin, timestamp, criteria, pool size and selected IDs. Require a reason for replacements and draw from remaining eligible people. Keep past results intact.
7. **Handle shortages.** If the request exceeds the eligible count, stop and display the available count. Never automatically lower the distance or fill from nearby students. Changes after cutoff require a separately announced draw.

**Worked example** — At a sample minimum of 100 km, a student at 99.9 km is excluded and one at exactly 100 km qualifies. If 12 unique students qualify for three places, each has a 3/12 or 25% chance. A student registered for all five activities still receives one entry in a program-wide draw.

### 6. Architecture and Neon PostgreSQL schema

Keep the original single Next.js application with App Router, TypeScript, Tailwind CSS, server actions and route handlers. Use Neon Auth for identity, Neon PostgreSQL with Drizzle ORM for application data and Vercel for deployment. Keep database credentials server-side. Store media in object storage with file keys and metadata in Neon. Confirm storage availability before enabling uploads.

| Table | Key data and constraints |
|---|---|
| profiles | Unique auth user ID, name, institution, department, year, approved account type |
| events, schedules | Unique slug, title, description, status, capacity, registration window, event ID, venue, start and end timestamps |
| event_coordinators | Event ID, user ID, duty, slot FACULTY / STUDENT_1 / STUDENT_2. Unique event and slot, unique event and user |
| registrations | Event ID, participant ID, status, QR token hash, timestamps. Unique event and participant. Rotate token on reactivation |
| attendance | Unique registration ID, check-in time, checked-in-by user ID |
| localities, travel_origins | Locality name, state, PIN, centre coordinates, source, participant, consent time, review status and calculated distance |
| draw_series, draws | Scope, campus point, minimum km, cutoff, attendance rule, requested count, admin ID, unique request ID, run time |
| draw_candidates, draw_results | Draw ID, participant ID, eligibility snapshot, selection order, replacement reason. Unique candidate per draw and unique selected participant per series |
| media, achievements, results | Event, title, object key or approved URL, relevant student, consent and publication status |
| certificates, audit_logs | Unique verification code and registration reference. Separate audit entries for actor, action, target and time |

Use foreign keys and indexes on event/status, participant and draw series. Restrict location records to authorized administrators. Set a deletion date for origin data after the draw review period and retain only necessary audit records. Validate upload type and size server-side. Keep unpublished media private.

### 7. Routes and implementation sequence

| Phase | Build | Completion check |
|---|---|---|
| 1. Foundation | Set up Next.js, Neon development database, Drizzle migrations, authentication and five seed events | Personal and institutional emails both work. Ordinary users cannot grant themselves privileges. |
| 2. Event setup | Build /admin/events, staffing editor, /events/[slug] and /schedule | Incomplete drafts stay hidden. One faculty with either one or two students can publish. |
| 3. Registration | Build /register, /dashboard and registration, cancellation and QR handlers | Two simultaneous requests for the last seat produce one confirmation. No fee or proof fields appear. |
| 4. Event operations | Build /coordinator, scoped QR scanner, manual roster lookup and /admin/participants | Repeated scans show the first check-in. Wrong-event and cancelled passes fail. |
| 5. Selection | Build /admin/random-picker with preview, run, history and replacement actions | Test boundary distances, missing locations, duplicate entries, insufficient candidates, repeated clicks and simultaneous draws. |
| 6. Content and launch | Add gallery, achievements, optional certificates, mobile accessibility checks and production deployment | Rehearse with test accounts, verify backups and rollback, then publish approved events. |

**Before opening registration** — Confirm dates, venues, seat limits, faculty and student names, campus location and registration deadline. Before opening draw entries, publish the chosen distance threshold, number of selections, cutoff and attendance rule. The example values above are for testing only.
