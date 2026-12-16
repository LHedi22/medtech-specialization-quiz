/** The three MedTech engineering specializations the quiz recommends between. */
export const PROGRAMS = ["SE", "CSE", "RE"] as const;
export type Program = (typeof PROGRAMS)[number];
