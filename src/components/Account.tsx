"use client";
import Image from "next/image";
import { startTransition, useActionState, useEffect, useId, useState, type ReactNode } from "react";
import { forgot, google, login, logout, newPassword, register, type Result } from "@/app/account/actions";
import { bag, useBag } from "@/lib/bag";
import { ink } from "@/lib/catalogue";
import { useWishlist, wishlist } from "@/lib/wishlist";
import { RoomLink, useGo } from "./PageTransition";
import { RoomTitle } from "./RoomTitle";

type Field = { name: string; label: string; type?: string; auto: string; hint?: string };
const EMAIL: Field = { name: "email", label: "Email", type: "email", auto: "email" };
const NEW: Field = { name: "password", label: "New password", type: "password", auto: "new-password", hint: "At least 8 characters." };

const forms = {
  login: { action: login, title: "Log in", note: "Good to see you back at the door.", button: "Log in", busy: "Logging in…", fields: [EMAIL, { name: "password", label: "Password", type: "password", auto: "current-password" }] },
  register: { action: register, title: "Make an account", note: "Your bag will follow you to any phone or computer.", button: "Make my account", busy: "One moment…", fields: [{ name: "name", label: "Name", auto: "name" }, EMAIL, { ...NEW, label: "Password" }] },
  forgot: { action: forgot, title: "Forgot your password?", note: "It happens. We’ll email you a link to set a new one.", button: "Email me a link", busy: "Sending…", fields: [EMAIL] },
  password: { action: newPassword, title: "Set a new password", note: "Then you’re straight back in.", button: "Save password", busy: "Saving…", fields: [NEW] },
} satisfies Record<string, { action: (s: Result, f: FormData) => Promise<Result>; title: string; note: string; button: string; busy: string; fields: Field[] }>;

export function AccountForm({ kind, next, notice, google }: { kind: keyof typeof forms; next?: string; notice?: string; google?: boolean }) {
  const f = forms[kind], go = useGo();
  const [state, action, pending] = useActionState<Result, FormData>(f.action, {});
  const to = state.next;
  useEffect(() => { if (to) void bag.sync().then(() => go(to, to.startsWith("/account") ? "Your account" : undefined)); }, [to, go]);
  const at = (path: string) => (next ? `${path}?next=${encodeURIComponent(next)}` : path);
  const busy = pending || !!to;

  return (
    <Frame title={state.sent ? "Check your email" : f.title} key={state.sent ? "sent" : "form"} note={state.sent ? undefined : f.note}>
      {state.sent ? (
        <div role="status">
          <p className="max-w-[38ch] text-xl leading-snug">{state.sent}</p>
          <p className="mt-4 max-w-[44ch] text-ink/75">It can take a minute or two. If it isn’t there, look in your spam folder.</p>
          <p className="mt-8"><RoomLink href={at("/account/login")} label="Log in" className="thread">Go to log in</RoomLink></p>
        </div>
      ) : (
        <>
          {notice && <p role="status" className="mb-8 max-w-[44ch] border-l-2 border-madder pl-4">{notice}</p>}
          {google && <GoogleButton next={next} />}
          {/* onSubmit keeps what was typed when there is an error; action still works before the page is ready */}
          <form action={action} onSubmit={(e) => { e.preventDefault(); const data = new FormData(e.currentTarget); startTransition(() => action(data)); }} className="grid gap-6">
            {next && <input type="hidden" name="next" value={next} />}
            {f.fields.map((x) => <Input key={x.name} {...x} />)}
            <p role="alert" className="text-madder empty:hidden">{state.error}</p>
            <button disabled={busy} className="hatch-solid h-14 px-8 text-lg disabled:opacity-70">{busy ? f.busy : f.button}</button>
          </form>
          <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3">
            {kind === "login" && <><RoomLink href={at("/account/register")} label="Make an account" className="thread">Make an account</RoomLink><RoomLink href="/account/forgot" label="New password" className="thread">Forgot your password?</RoomLink></>}
            {kind === "register" && <RoomLink href={at("/account/login")} label="Log in" className="thread">I already have an account</RoomLink>}
            {kind === "forgot" && <RoomLink href="/account/login" label="Log in" className="thread">Back to log in</RoomLink>}
          </div>
        </>
      )}
    </Frame>
  );
}

function GoogleButton({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<Result, FormData>(google, {});
  return (
    <form action={action} className="mb-8">
      {next && <input type="hidden" name="next" value={next} />}
      <button disabled={pending} className="flex h-14 w-full items-center justify-center gap-3 border border-ink/40 bg-white px-6 text-lg transition-colors hover:border-ink disabled:opacity-70">
        {/* Google's own mark: its rules don't allow it to be redrawn or recoloured */}
        <svg aria-hidden viewBox="0 0 48 48" className="size-5"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" /><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" /><path fill="#FBBC05" d="M10.53 28.59A14.5 14.5 0 0 1 9.77 24c0-1.6.27-3.14.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" /><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" /></svg>
        {pending ? "Opening Google…" : "Continue with Google"}
      </button>
      <p role="alert" className="mt-3 text-madder empty:hidden">{state.error}</p>
      <p className="mt-8 flex items-center gap-4 text-ink/75 before:h-px before:flex-1 before:bg-ink/25 after:h-px after:flex-1 after:bg-ink/25">or use your email</p>
    </form>
  );
}

function Input({ name, label, type = "text", auto, hint }: Field) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const secret = type === "password";
  return (
    <div>
      <label htmlFor={id} className="mb-2 block">{label}</label>
      <div className="relative">
        <input id={id} name={name} type={secret && shown ? "text" : type} autoComplete={auto} required minLength={auto === "new-password" ? 8 : undefined} aria-describedby={hint && `${id}-hint`}
          className={`h-14 w-full rounded-none border border-ink/40 bg-transparent px-4 text-lg outline-offset-0 focus-visible:outline-ink ${secret ? "pr-20" : ""}`} />
        {secret && <button type="button" onClick={() => setShown(!shown)} aria-label={shown ? "Hide password" : "Show password"} className="absolute inset-y-0 right-0 px-4">{shown ? "Hide" : "Show"}</button>}
      </div>
      {hint && <p id={`${id}-hint`} className="mt-2 text-[0.95rem] text-ink/75">{hint}</p>}
    </div>
  );
}

function Frame({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <div className="gutter grid min-h-[100svh] items-center gap-16 pt-28 pb-24 md:pt-36 lg:grid-cols-[minmax(0,1fr)_minmax(0,38vw)]">
      <div className="w-full max-w-xl">
        <RoomTitle className="text-[clamp(3rem,6.5vw,6.5rem)]">{title}</RoomTitle>
        {note && <p className="hand mt-4 max-w-[34ch] text-[1.2rem]">{note}</p>}
        <div className="mt-10">{children}</div>
      </div>
      <div className="relative hidden h-[min(72svh,52rem)] lg:block"><Image src={ink("jharokha", "neel", "large")} alt="" fill sizes="38vw" className="object-contain" /></div>
    </div>
  );
}

export function AccountHome({ name, email, notice }: { name: string; email: string; notice?: string }) {
  const go = useGo();
  const { count } = useBag(), wishes = useWishlist().count;
  const [leaving, setLeaving] = useState(false);
  const leave = () => { setLeaving(true); void wishlist.flush().then(() => bag.leave(logout)).then(() => go("/", "See you soon")); };
  return (
    <Frame title={name ? `Hello, ${name.split(/\s+/)[0]}` : "Your account"}>
      {notice && <p role="status" className="mb-8 max-w-[44ch] border-l-2 border-madder pl-4">{notice}</p>}
      <dl className="border-t border-ink/25">
        {[["Name", name || "Not given"], ["Email", email], ["Your bag", count ? `${count} ${count === 1 ? "item" : "items"}` : "Empty"], ["Wishlist", wishes ? `${wishes} ${wishes === 1 ? "design" : "designs"}` : "Empty"]].map(([k, v]) => (
          <div key={k} className="grid grid-cols-[6.5rem_1fr] gap-4 border-b border-ink/25 py-4"><dt>{k}</dt><dd className="min-w-0 break-words text-ink/80">{v}</dd></div>
        ))}
      </dl>
      <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
        <RoomLink href={count ? "/bag" : "/shop"} label={count ? "Your bag" : "Every design"} className="hatch-solid px-8 py-4">{count ? "See your bag" : "Shop all"}</RoomLink>
        {wishes > 0 && <RoomLink href="/wishlist" label="Your wishlist" className="thread">See your wishlist</RoomLink>}
        <RoomLink href="/account/forgot" label="New password" className="thread">Change password</RoomLink>
        <button type="button" onClick={leave} disabled={leaving} className="thread">{leaving ? "Logging out…" : "Log out"}</button>
      </div>
    </Frame>
  );
}
