import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";

import "../game/ceu-aberto.css";

const TITLE = "Céu Aberto — simulador de voo 3D";
const DESCRIPTION =
  "Simulador de voo arcade em 3D: escolhe um avião comercial ou militar, descola, aterra e cumpre missões ou faz carreira a transportar passageiros e mercadoria entre aeroportos.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  useEffect(() => {
    let stop: (() => void) | undefined;
    let cancelled = false;
    void import("../game/ceu-aberto").then((m) => {
      if (!cancelled) stop = m.startGame();
    });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, []);

  return (
    <div className="ceu">
      <canvas id="c" />
      <div id="fl" />
      <div id="hud">
        <span id="tm" />
        <span id="ri" />
        <span id="sc" />
      </div>
      <div id="msg" />
      <div id="warn" />
      <div id="mk">
        <b />
      </div>
      <div id="ins">
        <div>
          <b id="spd">0</b>
          <small>km/h</small>
        </div>
        <div>
          <b id="alt">0</b>
          <small>m alt.</small>
        </div>
        <div>
          <b id="vs">0</b>
          <small>m/s vert.</small>
        </div>
        <div id="st" />
      </div>
      <div id="thr">
        <span>MAX</span>
        <small>W</small>
        <div
          id="thrT"
          role="slider"
          aria-label="Alavanca de aceleração"
          aria-orientation="vertical"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={0}
        >
          <div id="thrF" />
          <div id="thrH" />
        </div>
        <small>S</small>
        <span>IDLE</span>
        <b id="thrP">0%</b>
      </div>
      <canvas id="map" width={220} height={220} aria-label="Mini-mapa dos aeroportos" />
      <button id="exit">Menu (Esc)</button>
      <div id="menu" className="s0">
        <div>
          <h1>Céu Aberto</h1>
          <p id="info" />
        </div>
        <div id="bot">
          <div id="modes">
            <button className="mode" data-m="free">
              <b>Voo livre</b>
              <span>Sem regras. Descola, voa e aterra nos aeroportos ao teu ritmo.</span>
            </button>
            <button className="mode" data-m="mis">
              <b>Missões</b>
              <span>
                Apanha passageiros num aeroporto e leva-os a outro. Aterragens suaves dão bónus.
              </span>
            </button>
            <button className="mode" data-m="car">
              <b>Carreira</b>
              <span>
                Começa com uma avioneta, faz trabalhos de passageiros ou mercadoria, ganha dinheiro
                e compra aviões maiores.
              </span>
            </button>
          </div>
          <div id="cards" />
          <div id="livs" />
          <div id="career" />
          <button id="go">Descolar</button>
          <button id="back">Mudar de modo</button>
          <small>
            W/S alavanca de aceleração · ↑↓←→ pilotar · G trem · F/V flaps (4 fases, ou teclas
            0–4) · B travão · Shift turbo · Espaço dispara (militares) · Esc menu
          </small>
        </div>
      </div>
    </div>
  );
}
