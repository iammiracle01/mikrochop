// Font CSS variables are injected via <link> in layout.tsx.
// This file exists so imports of named font objects don't break —
// each export is a plain object matching the shape next/font returns.

const makeFont = (family: string, variable: string) => ({
  variable,
  className: "",
  style: { fontFamily: family },
});

export const inter      = makeFont("'Inter', sans-serif",                "--font-body");
export const geist      = makeFont("'Geist', sans-serif",               "--font-geist");
export const bricolage  = makeFont("'Bricolage Grotesque', sans-serif",  "--font-display");
export const fraunces   = makeFont("'Fraunces', serif",                  "--font-serif");
export const dmSans     = makeFont("'DM Sans', sans-serif",              "--font-dm-sans");
export const syne       = makeFont("'Syne', sans-serif",                 "--font-syne");
export const outfit     = makeFont("'Outfit', sans-serif",               "--font-outfit");
