const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });
const shortDay = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

export const formatDate = (value: string, short = false) => (short ? shortDay : day).format(new Date(value));
export const plural = (count: number, word: string) => `${count.toLocaleString("en")} ${word}${count === 1 ? "" : "s"}`;
export const readingLabel = (minutes: number) => `${Math.max(1, minutes)} min read`;
export const articlePath = (slug: string) => `/article/${encodeURIComponent(slug)}`;
export const tagPath = (tag: string) => `/tags/${encodeURIComponent(tag)}`;
/** Lets screen readers and browsers pronounce and shape Hindi correctly. */
export const langOf = (text: string) => (/[ऀ-ॿ]/.test(text) ? "hi" : undefined);
