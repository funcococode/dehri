import { session } from "@/lib/supabase";
import type { Line } from "@/lib/bag";

const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

type Session = NonNullable<Awaited<ReturnType<typeof session>>>;

/** `lines` is null when the saved bag can't be read; the browser then keeps using its own copy. */
async function current({ db, user }: Session) {
  const { data, error } = await db.from("cart_items").select("slug:product_slug,colour:colour_id,size:size_label,qty").order("added_at", { ascending: false });
  if (error) console.error("Could not read the saved bag:", error.message);
  return reply({ user, lines: error ? null : data });
}
const isLine = (l: Line) => [l?.slug, l?.colour, l?.size].every((s) => typeof s === "string" && s.length < 200) && Number.isInteger(l.qty) && l.qty >= 0 && l.qty <= 20;

/** Who is logged in, and their bag. */
export async function GET() {
  const s = await session();
  return s ? current(s) : reply({ user: null });
}

/** Adds the bag filled before logging in to the account. */
export async function POST(request: Request) {
  const s = await session();
  if (!s) return reply({ user: null }, 401);
  const lines = await request.json().catch(() => null);
  if (!Array.isArray(lines) || lines.length > 200 || !lines.every(isLine)) return reply({ error: "Bad bag" }, 400);
  const { error } = await s.db.rpc("merge_bag", { lines });
  if (error) { console.error("Could not merge the bag:", error.message); return reply({ user: s.user, lines: null }); }
  return current(s);
}

/** Sets one line to a quantity; 0 removes it. */
export async function PUT(request: Request) {
  const s = await session();
  const body = await request.json().catch(() => null);
  if (!s || body?.owner !== s.user.id) return reply({ user: null }, 401);
  if (!isLine(body)) return reply({ error: "Bad line" }, 400);
  const key = { product_slug: body.slug, colour_id: body.colour, size_label: body.size };
  const { error } = body.qty
    ? await s.db.from("cart_items").upsert({ user_id: s.user.id, ...key, qty: body.qty })
    : await s.db.from("cart_items").delete().match({ user_id: s.user.id, ...key });
  if (!error) return reply({ ok: true });
  if (error.code === "23503") return reply({ error: "No longer sold" }, 409);
  console.error("Could not save the bag:", error.message);
  return reply({ error: "Not saved" }, 500);
}
