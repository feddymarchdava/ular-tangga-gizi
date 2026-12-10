import { useEffect, useMemo, useState } from "react";
import { Dialog } from "./Dialog";
import { PawnIcon } from "./PawnIcon";
import { boardThemes } from "../data/boardThemes";
import type { QuestionLevel } from "../engine/game";
import {
  changeRoomColor, createRoom, joinRoom, leaveRoom, onlineAvailable, readRoom, watchPresence,
  getValidRoomPlayers, normalizeRoom, PAWN_COLORS, startRoom, subscribeRoom, updateRoomConfig, type OnlineRoom,
} from "../services/onlineRoom";

export interface OnlineSession { code: string; playerId: string; hostId: string }
interface Props {
  close: () => void;
  initialCode?: string;
  themeIndex: number;
  quizEnabled: boolean;
  questionLevel: QuestionLevel;
  forceSix: boolean;
  onEnterGame: (session: OnlineSession, room: OnlineRoom) => void;
  onSfx?: () => void;
}

export function OnlineLobby({ close, initialCode = "", themeIndex, quizEnabled, questionLevel, forceSix, onEnterGame, onSfx }: Props) {
  const [tab, setTab] = useState<"create" | "join">(initialCode ? "join" : "create");
  const [name, setName] = useState("");
  const [code, setCode] = useState(() => normalizeRoom(initialCode));
  const [room, setRoom] = useState<OnlineRoom | null>(null);
  const [session, setSession] = useState<OnlineSession | null>(null);
  const [icon, setIcon] = useState(0);
  const [selectedTheme, setSelectedTheme] = useState(themeIndex);
  const [selectedQuiz, setSelectedQuiz] = useState(quizEnabled);
  const [selectedLevel, setSelectedLevel] = useState<QuestionLevel>(questionLevel);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const available = onlineAvailable();
  const roster = useMemo(() => getValidRoomPlayers(room?.players).sort((a, b) => a.seat - b.seat), [room]);

  useEffect(() => {
    if (!session) return;
    const stopPresence = watchPresence(session.code, session.playerId);
    const stopRoom = subscribeRoom(session.code, (next) => {
      if (!next) { setError("Room ini sudah tidak tersedia."); setRoom(null); return; }
      setRoom(next);
      const self = next.players?.[session.playerId];
      if (self && "icon" in self) setIcon(self.icon);
      if (next.status === "playing" && next.game) onEnterGame(session, next);
    });
    return () => { stopPresence(); stopRoom(); };
  }, [session, onEnterGame]);

  async function perform(task: () => Promise<void>) {
    setError(""); setBusy(true);
    try { await task(); } catch (e) { setError(e instanceof Error ? e.message : "Terjadi kendala. Coba lagi."); }
    finally { setBusy(false); }
  }
  function enter(result: { code: string; playerId: string }, hostId = result.playerId) {
    setCode(result.code);
    setSession({ ...result, hostId });
  }
  async function copy(text: string, label: string) {
    try { await navigator.clipboard.writeText(text); setError(`${label} disalin.`); }
    catch { setError("Clipboard tidak tersedia. Silakan salin kode secara manual."); }
  }
  const inviteUrl = room ? `${location.origin}${location.pathname}?room=${room.code}` : "";
  const self = session ? room?.players?.[session.playerId] : undefined;

  return (
    <Dialog title={room ? "Lobby Online" : "Main Online"} close={async () => {
      if (session) await leaveRoom(session.code, session.playerId).catch(() => undefined);
      close();
    }} wide className="online-dialog">
      {!available && <div className="online-notice" role="status">
        Mode online belum disiapkan. Admin game perlu mengisi variabel konfigurasi Firebase `VITE_FIREBASE_*`; mode Solo, Pass N Play, dan Lawan Komputer tetap bisa dimainkan.
      </div>}
      {!room && <>
        <div className="online-tabs" role="tablist" aria-label="Pilihan room">
          <button type="button" role="tab" aria-selected={tab === "create"} onClick={() => { setTab("create"); onSfx?.(); }}>Buat Room</button>
          <button type="button" role="tab" aria-selected={tab === "join"} onClick={() => { setTab("join"); onSfx?.(); }}>Gabung Room</button>
        </div>
        <label className="online-field">Nama pemain
          <input value={name} maxLength={18} placeholder="Masukkan nama" onChange={(e) => setName(e.target.value)} />
        </label>
        {tab === "create" ? <>
          <label className="online-field">Warna bidak
            <select value={icon} onChange={(e) => setIcon(Number(e.target.value))}>{PAWN_COLORS.map((color, i) => <option key={color} value={i}>{color}</option>)}</select>
          </label>
          <label className="online-field">Tema papan
            <select value={selectedTheme} onChange={(e) => setSelectedTheme(Number(e.target.value))}>{boardThemes.map((theme, i) => <option key={theme.name} value={i}>{theme.name}</option>)}</select>
          </label>
          <label className="online-field">Mode kuis
            <select value={selectedQuiz ? "yes" : "no"} onChange={(e) => setSelectedQuiz(e.target.value === "yes")}><option value="yes">Aktif</option><option value="no">Nonaktif</option></select>
          </label>
          {selectedQuiz && <label className="online-field">Jenjang pertanyaan
            <select value={selectedLevel} onChange={(e) => setSelectedLevel(e.target.value as QuestionLevel)}><option value="all">Semua jenjang</option><option value="SD">SD</option><option value="SD-SMP">SD–SMP</option><option value="SMP-SMA">SMP–SMA</option></select>
          </label>}
          <button className="action blue full" disabled={!available || busy} onClick={() => perform(async () => {
            const result = await createRoom({ name, icon, themeIndex: selectedTheme, quizEnabled: selectedQuiz, questionLevel: selectedLevel, forceSix });
            enter(result);
          })}>{busy ? "Membuat room…" : "Buat Room"}</button>
        </> : <>
          <label className="online-field">Kode room
            <input className="online-code-input" value={code} maxLength={6} placeholder="ABC234" autoCapitalize="characters" onChange={(e) => setCode(normalizeRoom(e.target.value))} />
          </label>
          <button className="action blue full" disabled={!available || busy} onClick={() => perform(async () => {
            const result = await joinRoom(code, name);
            const snapshotRoom = await readRoom(result.code);
            enter(result, snapshotRoom?.hostId);
          })}>{busy ? "Menghubungkan…" : "Gabung Room"}</button>
        </>}
      </>}
      {room && session && <>
        <div className="online-room-code"><span>KODE ROOM</span><strong>{room.code}</strong>
          <div><button type="button" onClick={() => copy(room.code, "Kode room")}>Salin Kode</button><button type="button" onClick={() => copy(inviteUrl, "Link undangan")}>Salin Link</button></div>
        </div>
        <h3 className="online-player-heading">Pemain ({roster.length}/4)</h3>
        <div className="online-roster">
          {roster.map((person) => <div className="online-person" key={person.playerId}>
            <PawnIcon icon={person.icon} size={25} />
            <span>{person.name}{person.playerId === session.playerId ? " (Kamu)" : ""}</span>
            {person.host && <b className="online-host">HOST</b>}
            <small className={person.connected ? "online-connected" : "online-away"}>{person.connected ? "Online" : "Terputus"}</small>
          </div>)}
          {Array.from({ length: 4 - roster.length }, (_, i) => <div className="online-person online-empty" key={`empty-${i}`}>Menunggu pemain…</div>)}
        </div>
        {room.status === "waiting" && <>
          <label className="online-field">Bidak kamu
            <select value={self?.icon ?? icon} onChange={(e) => perform(() => changeRoomColor(room.code, session.playerId, Number(e.target.value)))}>
              {PAWN_COLORS.map((color, i) => <option key={color} value={i} disabled={roster.some((p) => p.playerId !== session.playerId && p.icon === i)}>{color}</option>)}
            </select>
          </label>
          {session.playerId === room.hostId && <>
            <label className="online-field">Tema papan
              <select value={room.config.themeIndex} onChange={(e) => perform(() => updateRoomConfig(room.code, session.playerId, { ...room.config, themeIndex: Number(e.target.value) }))}>{boardThemes.map((theme, i) => <option key={theme.name} value={i}>{theme.name}</option>)}</select>
            </label>
            <label className="online-field">Kuis gizi
              <select value={room.config.quizEnabled ? "yes" : "no"} onChange={(e) => perform(() => updateRoomConfig(room.code, session.playerId, { ...room.config, quizEnabled: e.target.value === "yes" }))}><option value="yes">Aktif</option><option value="no">Nonaktif</option></select>
            </label>
            {room.config.quizEnabled && <label className="online-field">Jenjang pertanyaan
              <select value={room.config.questionLevel} onChange={(e) => perform(() => updateRoomConfig(room.code, session.playerId, { ...room.config, questionLevel: e.target.value as QuestionLevel }))}><option value="all">Semua jenjang</option><option value="SD">SD</option><option value="SD-SMP">SD–SMP</option><option value="SMP-SMA">SMP–SMA</option></select>
            </label>}
            <button className="action green full" disabled={busy || roster.length < 2} onClick={() => perform(() => startRoom(room.code, session.playerId))}>Mulai Permainan</button>
            {roster.length < 2 && <small className="online-hint">Butuh minimal 2 pemain untuk memulai.</small>}
          </>}
        </>}
        {room.status !== "waiting" && <button className="action green full" onClick={() => room.game && onEnterGame(session, room)}>Masuk ke Permainan</button>}
      </>}
      {error && <p className="online-error" role="status">{error}</p>}
    </Dialog>
  );
}
