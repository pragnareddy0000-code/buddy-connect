const FALLBACK_POSTERS_BY_SLUG: Record<string, string> = {
  "student-networking": "/images/events/student-networking.jpg",
  "campus-tour": "/images/events/campus-tour.jpg",
  "international-tech-expert-session":
    "/images/events/international-tech-expert-session.jpg",
  "study-abroad": "/images/events/study-abroad.jpg",
  "fun-activities": "/images/events/fun-activities.jpg",
};

const FALLBACK_IMAGES = [
  "/images/events/student-networking.jpg",
  "/images/events/campus-tour.jpg",
  "/images/events/international-tech-expert-session.jpg",
  "/images/events/study-abroad.jpg",
  "/images/events/fun-activities.jpg",
  "/images/bathukamma/bathukamma.jpeg",
];

/** Resolve a card poster URL for the public homepage activity grid. */
export function getHomepageEventPoster(
  slug: string,
  posterUrl: string | null | undefined,
  index: number
): string {
  return (
    posterUrl ||
    FALLBACK_POSTERS_BY_SLUG[slug] ||
    FALLBACK_IMAGES[index % FALLBACK_IMAGES.length]
  );
}

/** Resolve an explicit or slug-mapped fallback poster URL for event pages. */
export function getEventPoster(
  slug: string,
  posterUrl: string | null | undefined
): string | null {
  return posterUrl || FALLBACK_POSTERS_BY_SLUG[slug] || null;
}
