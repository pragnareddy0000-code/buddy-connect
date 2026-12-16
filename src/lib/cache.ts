import { revalidateTag } from "next/cache";

export const PUBLIC_PROGRAM_TAG = "public-program";

export function invalidatePublicProgramCache() {
  revalidateTag(PUBLIC_PROGRAM_TAG, { expire: 0 });
}
