import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { History, KeyRound, Lock, Snowflake, Trash2, Swords, Trophy } from "lucide-react";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Header } from "@/components/ladder/Header";
import { TierEditor } from "@/components/ladder/TierEditor";
import { Avatar } from "@/components/ladder/Rankings";
import { ladderQueryOf, subAccessQuery } from "@/lib/ladder";
import { PVP_LADDER, SUB_LADDER, type LadderConfig } from "@/lib/ladders";
import { themeClass } from "@/lib/ladder-context";
import {
  addPlayer, lockStaff, removePlayer, resetStaffPassword, setSubLadderLocked, staffStatus, unlockStaff, updateRegion,
} from "@/lib/staff.functions";
import { TournamentManager } from "@/components/ladder/TournamentManager";
import { WinterCupManager } from "@/components/ladder/WinterCupManager";
import { UsernameChanges } from "@/components/ladder/UsernameChanges";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { REGIONS } from "@/lib/kits";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Staff Panel — PvP Ladder" },
      { name: "description", content: "Staff panel for assigning PvP Ladder tiers." },
      { property: "og:title", content: "Staff Panel — PvP Ladder" },
      { property: "og:description", content: "Staff panel for assigning tiers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

const inputCls = "w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring";
const btnCls = "rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50";
const errMsg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");

function ResetForm({ onDone }: { onDone: () => void }) {
  const reset = useServerFn(resetStaffPassword);
  const [code, setCode] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw !== pw2) { toast.error("Passwords don't match"); return; }
    setBusy(true);
    try {
      const r = await reset({ data: { code, password: pw } });
      if (r.ok) { toast.success("Staff password changed"); onDone(); } else toast.error("Wrong secret code");
    } catch (err) { toast.error(errMsg(err)); }
    setBusy(false);
  };
  return (
    <form onSubmit={submit} className="space-y-3">
      <input className={inputCls} type="password" placeholder="Secret code" value={code} onChange={(e) => setCode(e.target.value)} required />
      <input className={inputCls} type="password" placeholder="New password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} required minLength={6} />
      <input className={inputCls} type="password" placeholder="Repeat new password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} required minLength={6} />
      <button className={`${btnCls} w-full`} disabled={busy}>{busy ? "Saving…" : "Change password"}</button>
      <button type="button" className="w-full text-sm text-muted-foreground hover:text-foreground" onClick={onDone}>Cancel</button>
    </form>
  );
}

function PasswordForm({ onUnlocked }: { onUnlocked: () => void }) {
  const unlock = useServerFn(unlockStaff);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setWrong(false);
    try {
      const r = await unlock({ data: { password } });
      if (r.ok) onUnlocked(); else setWrong(true);
    } catch (err) { toast.error(errMsg(err)); }
    setBusy(false);
  };
  return (
    <div className="mx-auto mt-10 max-w-sm rounded-xl border bg-panel p-6">
      <div className="mb-4 flex items-center gap-2">
        <Lock className="h-5 w-5 text-primary" />
        <h1 className="font-display text-2xl font-bold">Staff access</h1>
      </div>
      <form onSubmit={submit} className="space-y-3">
        <input className={inputCls} type="password" placeholder="Staff password" autoComplete="current-password"
          value={password} onChange={(e) => setPassword(e.target.value)} required />
        {wrong && <p className="text-sm text-destructive">Incorrect password</p>}
        <button className={`${btnCls} w-full`} disabled={busy}>{busy ? "Checking…" : "Enter"}</button>
      </form>
    </div>
  );
}

function ResetPasswordDialog({ onDone }: { onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const close = () => { setOpen(false); onDone(); };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <KeyRound className="h-4 w-4" /> Reset password
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-display">Reset staff password</DialogTitle>
          <DialogDescription>
            Enter the secret code and choose a new staff password. Everyone currently signed in gets logged out.
          </DialogDescription>
        </DialogHeader>
        <ResetForm onDone={close} />
      </DialogContent>
    </Dialog>
  );
}

// Lets staff open or close the Subtiers ladder to everyone.
function SubVisibility() {
  const qc = useQueryClient();
  const { data: access } = useQuery(subAccessQuery);
  const setLocked = useServerFn(setSubLadderLocked);
  const [busy, setBusy] = useState(false);
  const locked = access?.locked ?? true;
  const change = async () => {
    if (locked && !confirm("Open the Subtiers ladder to everyone?")) return;
    setBusy(true);
    try {
      await setLocked({ data: { locked: !locked } });
      await qc.invalidateQueries({ queryKey: ["staff"] });
      await qc.invalidateQueries({ queryKey: ["ladder"] });
      toast.success(locked ? "Subtiers is now open to everyone" : "Subtiers is now staff only");
    } catch (err) { toast.error(errMsg(err)); }
    finally { setBusy(false); }
  };
  return (
    <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-panel p-5">
      <div>
        <h2 className="flex items-center gap-2 font-display text-xl font-bold">
          <Lock className="h-4 w-4 text-primary" /> Subtiers visibility
        </h2>
        <p className="text-sm text-muted-foreground">
          {locked ? "Locked: only staff can see the Subtiers ladder." : "Open: everyone can see the Subtiers ladder."}
        </p>
      </div>
      <button className={btnCls} disabled={busy || !access} onClick={change}>
        {locked ? "Unlock for everyone" : "Lock (staff only)"}
      </button>
    </section>
  );
}

function AdminPanel({ ladder }: { ladder: LadderConfig }) {
  const qc = useQueryClient();
  const sub = ladder.id === "sub";
  const { data: players = [] } = useQuery(ladderQueryOf(ladder));
  const add = useServerFn(addPlayer);
  const saveRegion = useServerFn(updateRegion);
  const del = useServerFn(removePlayer);
  const [name, setName] = useState("");
  const [region, setRegion] = useState("EU");
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("");
  const [tab, setTab] = useState("tiers");
  const refresh = () => qc.invalidateQueries({ queryKey: ["ladder"] });

  const run = async (fn: () => Promise<unknown>) => {
    try { await fn(); await refresh(); } catch (err) { toast.error(errMsg(err)); }
  };

  const onAdd = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    await run(async () => {
      const r = await add({ data: { username: name, region, ladder: ladder.id } });
      toast.success(`Added ${r.username}`); setName("");
    });
    setBusy(false);
  };

  const list = [...players].sort((a, b) => a.username.localeCompare(b.username))
    .filter((p) => p.username.toLowerCase().includes(filter.toLowerCase()));

  const tiersContent = (
    <>
      <section className="rounded-xl border bg-panel p-5">
        <h2 className="mb-3 font-display text-xl font-bold">Add player</h2>
        <form onSubmit={onAdd} className="flex flex-wrap gap-3">
          <input className={`${inputCls} max-w-xs`} placeholder="Minecraft username" value={name} onChange={(e) => setName(e.target.value)} required />
          <select className={`${inputCls} w-24`} value={region} onChange={(e) => setRegion(e.target.value)}>
            {REGIONS.map((r) => <option key={r}>{r}</option>)}
          </select>
          <button className={btnCls} disabled={busy}>{busy ? "Looking up…" : "Look up & add"}</button>
        </form>
        <p className="mt-2 text-xs text-muted-foreground">Player info is fetched from crafty.gg.</p>
      </section>

      <section className="rounded-xl border bg-panel p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold">Assign tiers</h2>
          <input className={`${inputCls} max-w-xs`} placeholder="Filter players…" value={filter} onChange={(e) => setFilter(e.target.value)} />
        </div>
        <div className="space-y-3">
          {list.map((p) => (
            <div key={p.id} className="rounded-lg border bg-row p-4">
              <div className="mb-3 flex items-center gap-3">
                <Avatar p={p} className="h-10" />
                <span className="font-display text-lg font-bold">{p.username}</span>
                <span className="text-sm text-muted-foreground">{p.points} LP</span>
                <select className="ml-auto rounded-md border bg-background px-2 py-1 text-sm" value={p.region}
                  onChange={(e) => run(() => saveRegion({ data: { playerId: p.id, region: e.target.value, ladder: ladder.id } }))}>
                  {REGIONS.map((r) => <option key={r}>{r}</option>)}
                </select>
                <button aria-label={`Remove ${p.username}`} className="text-muted-foreground hover:text-destructive"
                  onClick={() => { if (confirm(`Remove ${p.username} from the ladder?`)) run(() => del({ data: { playerId: p.id, ladder: ladder.id } })); }}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {ladder.kits.map((k) => (
                  <TierEditor ladder={ladder.id} key={`${k.id}-${p.tiers[k.id]}-${p.tierLP[k.id]}-${p.bonuses[k.id]}-${JSON.stringify(p.synced?.[k.id]?.categories ?? null)}`} playerId={p.id} kit={k}
                    tier={p.tiers[k.id]} lp={p.tierLP[k.id] ?? null} bonus={p.bonuses[k.id] ?? 0}
                    categories={p.synced?.[k.id]?.categories ?? null} refresh={refresh} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

    </>
  );

  return (
    <main className="mx-auto mt-6 max-w-6xl">
      {sub && <div className="mb-6"><SubVisibility /></div>}
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList aria-label="Staff panel sections" className={`mb-4 grid h-auto min-h-11 w-full ${sub ? "grid-cols-3 sm:max-w-xl" : "grid-cols-2 sm:grid-cols-4 sm:max-w-3xl"}`}>
          <TabsTrigger value="tiers" className="h-full gap-2 data-[state=active]:text-primary">
            <Swords className="h-4 w-4" /> Tier Assign
          </TabsTrigger>
          <TabsTrigger value="tournaments" className="h-full gap-2 data-[state=active]:text-primary">
            <Trophy className="h-4 w-4" /> Tournaments
          </TabsTrigger>
          {!sub && (
            <TabsTrigger value="wintercup" className="h-full gap-2 whitespace-normal text-center data-[state=active]:text-primary">
              <Snowflake className="h-4 w-4" /> Winter Cup
            </TabsTrigger>
          )}
          <TabsTrigger value="usernames" className="h-full gap-2 whitespace-normal text-center data-[state=active]:text-primary">
            <History className="hidden h-4 w-4 shrink-0 sm:block" /> Username Changes
          </TabsTrigger>
        </TabsList>
        <TabsContent value="tiers" forceMount className="space-y-6 data-[state=inactive]:hidden">
          {tiersContent}
        </TabsContent>
        <TabsContent value="tournaments" forceMount className="data-[state=inactive]:hidden">
          <TournamentManager ladder={ladder} />
        </TabsContent>
        {!sub && (
          <TabsContent value="wintercup" forceMount className="data-[state=inactive]:hidden">
            <WinterCupManager />
          </TabsContent>
        )}
        <TabsContent value="usernames" forceMount className="data-[state=inactive]:hidden">
          <UsernameChanges active={tab === "usernames"} />
        </TabsContent>
      </Tabs>
    </main>
  );
}

function AdminPage() {
  const qc = useQueryClient();
  const status = useServerFn(staffStatus);
  const lock = useServerFn(lockStaff);
  const { data, isLoading } = useQuery({ queryKey: ["staff"], queryFn: () => status() });
  const recheck = () => qc.invalidateQueries({ queryKey: ["staff"] });
  const [ladderId, setLadderId] = useState<"pvp" | "sub">("pvp");
  const ladder = ladderId === "sub" ? SUB_LADDER : PVP_LADDER;
  const pill = "rounded-full px-4 py-1.5 font-display text-sm font-bold transition-colors";
  return (
    <div className={`min-h-screen px-4 pb-16 ${themeClass(ladder)}`}>
      <Header />
      {isLoading ? (
        <p className="mt-10 text-center text-muted-foreground">Loading…</p>
      ) : !data?.staff ? (
        <PasswordForm onUnlocked={recheck} />
      ) : (
        <>
          <div className="mx-auto mt-4 flex max-w-6xl flex-wrap items-center justify-between gap-4">
            <div className="flex items-center rounded-full border bg-background/60 p-1" role="tablist" aria-label="Ladder to manage">
              <button role="tab" aria-selected={ladderId === "pvp"} onClick={() => setLadderId("pvp")}
                className={`${pill} ${ladderId === "pvp" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>Tiers</button>
              <button role="tab" aria-selected={ladderId === "sub"} onClick={() => setLadderId("sub")}
                className={`${pill} ${ladderId === "sub" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>Subtiers</button>
            </div>
            <div className="flex items-center gap-4">
            <ResetPasswordDialog onDone={recheck} />
            <button className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
              onClick={async () => { await lock(); recheck(); }}>
              <Lock className="h-4 w-4" /> Lock staff panel
            </button>
            </div>
          </div>
          <AdminPanel key={ladder.id} ladder={ladder} />
        </>
      )}
    </div>
  );
}
