import data from "@/data/products.json";

export type Colour = { id: string; name: string; family: string; base: string; accent: string; third: string; wall: string };
export type Size = { label: string; add: number };
export type Product = {
  slug: string; name: string; category: RoomSlug; price: number; fabric: string; blurb: string;
  sizes: Size[]; care: string; includes: string; colours: Colour[];
};
export type RoomSlug = "cushion-covers" | "sofa-throws" | "bedsheets" | "curtains";
export type Room = { slug: RoomSlug; name: string; one: string; line: string; cover: [string, string] };

export const products = data as unknown as Product[];

export const rooms: Room[] = [
  { slug: "cushion-covers", name: "Cushion covers", one: "Cushion cover", line: "The quickest way to change a room, and the easiest to change back.", cover: ["makhmal", "bottle"] },
  { slug: "sofa-throws", name: "Sofa throws", one: "Sofa throw", line: "Thrown over an arm, pulled over knees, fought over by nine o’clock.", cover: ["lehar", "rani"] },
  { slug: "bedsheets", name: "Bedsheets", one: "Bedsheet", line: "You spend a third of the day here. Give it a colour you like waking up in.", cover: ["bageecha", "baagh"] },
  { slug: "curtains", name: "Curtains", one: "Curtain", line: "The largest piece of cloth in the house, and the one that decides the light.", cover: ["jharokha", "neel"] },
];

export const roomOf = (slug: string) => rooms.find((r) => r.slug === slug);
export const productOf = (slug: string) => products.find((p) => p.slug === slug);
export const colourOf = (p: Product, id?: string | null) => p.colours.find((c) => c.id === id) ?? p.colours[0];
export const image = (slug: string, colour: string, detail = false) => `/images/photo-${slug}-${colour}${detail ? "-detail" : ""}.webp`;
/** The same picture as an engraving. `large` and `detail` are cut finer, for bigger plates. */
export const ink = (slug: string, colour: string, cut?: "large" | "detail") => `/images/pen-${slug}-${colour}${cut ? `-${cut}` : ""}.webp`;
export const families = ["Red", "Pink", "Yellow", "Green", "Blue", "Purple", "Neutral"] as const;
export const familyHex: Record<string, string> = { Red: "#a3182f", Pink: "#d9577a", Yellow: "#e0951f", Green: "#2f6b4b", Blue: "#25477f", Purple: "#5d2f69", Neutral: "#dcdad8" };

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
export const money = (n: number) => inr.format(n);
