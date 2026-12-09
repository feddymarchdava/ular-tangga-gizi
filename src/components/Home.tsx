import emblem from "../assets/emblem.webp";
import solo from "../assets/solo.webp";
import pass from "../assets/pass.webp";
import bot from "../assets/bot.webp";
import speaker from "../assets/speaker.webp";
import settings from "../assets/settings.webp";
import "./Home.css";

type HomeMode = "solo" | "pass" | "bot";

interface Props {
  onMode: (mode: HomeMode) => void;
  onSettings: () => void;
  sound: boolean;
  onSound: () => void;
}

const modes = [
  { id: "solo", title: "Solo", caption: "1 pemain", art: solo },
  { id: "pass", title: "Pass N Play", caption: "2–4 pemain", art: pass },
  { id: "bot", title: "Lawan Komputer", caption: "Kamu vs Bot Gizi", art: bot },
] as const;

export default function Home({ onMode, onSettings, sound, onSound }: Props) {
  return (
    <main className="gizi-home">
      <div className="gh-pattern" aria-hidden="true" />
      <header className="gh-hud">
        <button
          className={"gh-tool gh-tool-sound" + (sound ? "" : " gh-silent")}
          aria-label="Audio permainan"
          aria-pressed={sound}
          title={sound ? "Matikan audio" : "Nyalakan audio"}
          onClick={onSound}
        >
          <img src={speaker} alt="" />
        </button>
        <button
          className="gh-tool gh-tool-settings"
          aria-label="Pengaturan"
          onClick={onSettings}
        >
          <img src={settings} alt="" />
        </button>
      </header>
      <div className="gh-stage">
        <h1 className="gh-title">
          <img src={emblem} alt="Ular Tangga Gizi" fetchPriority="high" />
        </h1>
        <section className="gh-modes" aria-label="Pilih mode permainan">
          {modes.map((mode) => (
            <button
              className={"gh-mode gh-" + mode.id}
              key={mode.id}
              onClick={() => onMode(mode.id)}
            >
              <span className="gh-mode-inner">
                <img className="gh-character" src={mode.art} alt="" />
                <span className="gh-name">{mode.title}</span>
                <span className="gh-caption">{mode.caption}</span>
              </span>
            </button>
          ))}
        </section>
      </div>
    </main>
  );
}
