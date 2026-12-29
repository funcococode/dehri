import { session } from "@/lib/supabase";

const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

/** `items` is null when the saved wishlist can't be read; the browser then keeps using its own copy. */
export async function GET() {
  const s = await session();
  if (!s) return reply({ owner: null, items: null });
  const { data, error } = await s.db.from("wishlist_items").select("slug:product_slug,colour:colour_id").order("added_at", { ascending: false });
  if (error) console.error("Could not read the wishlist:", error.message);
  return reply({ owner: s.user.id, items: error ? null : data });
}

/** Saves one product and colour, or takes it off. */
export async function PUT(request: Request) {
  const s = await session();
  const body = await request.json().catch(() => null);
  if (!s || body?.owner !== s.user.id) return reply({ error: "Not logged in" }, 401);
  if (![body.slug, body.colour].every((x) => typeof x === "string" && x.length < 200) || typeof body.saved !== "boolean") return reply({ error: "Bad item" }, 400);
  const row = { user_id: s.user.id, product_slug: body.slug, colour_id: body.colour };
  const { error } = body.saved
    ? await s.db.from("wishlist_items").upsert(row, { ignoreDuplicates: true })
    : await s.db.from("wishlist_items").delete().match(row);
  if (!error) return reply({ ok: true });
  if (error.code === "23503") return reply({ error: "No longer sold" }, 409);
  console.error("Could not save the wishlist:", error.message);
  return reply({ error: "Not saved" }, 500);
}
