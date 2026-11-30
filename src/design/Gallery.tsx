import type { ChartSpec } from "../contract/chart";
import { Chart } from "../charts";
import { BigNumber } from "./BigNumber";
import { Card } from "./Card";
import { Chip } from "./Chip";
import { Tabs } from "./Tabs";

// Synthetic values only: this page shows the look, not real games.

const points: ChartSpec = {
  kind: "line",
  title: "Points, last 10 games",
  axes: { x: { label: "Game" }, y: { label: "Points", unit: "points" } },
  series: [{ column: 1, label: "Player One" }],
  table: {
    columns: ["Game", "Points"],
    rows: [
      ["G1", 18],
      ["G2", 24],
      ["G3", 21],
      ["G4", 27],
      ["G5", 25],
      ["G6", 29],
      ["G7", 26],
      ["G8", 34],
      ["G9", 30],
      ["G10", 28],
    ],
  },
  markPeak: true,
};

const threes: ChartSpec = {
  kind: "bar",
  title: "3PT% by month",
  axes: { x: { label: "Month" }, y: { label: "3PT%", unit: "%", domain: [0, 50] } },
  series: [{ column: 1, label: "Lakers" }],
  table: {
    columns: ["Month", "3PT%"],
    rows: [
      ["Oct", 36],
      ["Nov", 39],
      ["Dec", 34],
      ["Jan", 41],
    ],
  },
};

const winProbability: ChartSpec = {
  kind: "area",
  title: "Win probability",
  axes: { x: { label: "Minute" }, y: { label: "Win probability", unit: "%", domain: [0, 100] } },
  series: [{ column: 1, label: "LAL" }],
  table: {
    columns: ["Minute", "LAL"],
    rows: [
      [0, 40],
      [6, 44],
      [12, 42],
      [18, 51],
      [24, 55],
      [30, 60],
      [36, 66],
      [42, 64],
      [46, 71],
    ],
  },
};

const players = [
  { name: "Player One", rating: "A", tone: "gold" },
  { name: "Player Two", rating: "B+", tone: "purple" },
  { name: "Player Three", rating: "C", tone: "neutral" },
] as const;

/** The design fixture page: every component of the look, on synthetic data. */
export function Gallery() {
  return (
    <div className="kit" data-ready="true">
      <h1 className="kit-title">Design kit</h1>
      <Card dither>
        <div className="kit-score">
          <span className="kit-team">LAL</span>
          <BigNumber value="112" tone="gold" size="huge" />
          <span className="kit-dash" aria-hidden="true">
            –
          </span>
          <BigNumber value="108" size="huge" />
          <span className="kit-team">BOS</span>
        </div>
        <p className="kit-clock">Q4 2:31</p>
      </Card>
      <div className="kit-tiles">
        <Card>
          <BigNumber value="28-14" label="Record" />
        </Card>
        <Card>
          <BigNumber value="4th" label="West" />
        </Card>
        <Card>
          <BigNumber value="+6.2" label="Net rating" />
        </Card>
      </div>
      <Card layer="raised">
        <Tabs
          label="Box score views"
          tabs={[
            {
              id: "box",
              label: "Box score",
              panel: (
                <ul className="kit-players">
                  {players.map((p) => (
                    <li key={p.name}>
                      {p.name}
                      <Chip tone={p.tone} title={`Rating ${p.rating}`}>
                        {p.rating}
                      </Chip>
                    </li>
                  ))}
                </ul>
              ),
            },
            { id: "plays", label: "Plays", panel: <p>Plays appear here.</p> },
            { id: "lineups", label: "Lineups", panel: <p>Lineups appear here.</p> },
          ]}
        />
      </Card>
      <div className="kit-charts">
        <Card>
          <Chart spec={points} />
        </Card>
        <Card>
          <Chart spec={threes} />
        </Card>
        <Card>
          <Chart spec={winProbability} />
        </Card>
      </div>
    </div>
  );
}
