/** "45%" in English, "45 %" (narrow no-break space) in French. */
export const percent = (n: number, locale: string) => `${n}${locale === "fr" ? "\u202f" : ""}%`;
