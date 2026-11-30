import { useSeason } from "../../../data/client";
import { BigNumber, Card } from "../../../design";
import { currentProbability, gameTime, series, swings, winProbability } from "../../../model/winprob";
import { formatClock, isLakers, periodLabel } from "../format";
import { DetailState } from "../freshness";
import type { LivePanelProps } from "../panels";
import { ProbabilityChart } from "./ProbabilityChart";
import "./winprob.css";

function swingSize(change: number) {
  const magnitude = Math.abs(change) * 100;
  const size = magnitude < 0.05 ? "<0.1" : magnitude.toFixed(1);
  return `${change > 0 ? "+" : "−"}${size} pp`;
}

export function WinProbabilityPanel(props: LivePanelProps) {
  const { data: season } = useSeason();
  return (
    <Card title="Win probability" dither>
      <DetailState {...props} what="win probability">
        {({ game, plays }) => {
          const lakersSide = isLakers(game.home) ? "home" : "away";
          const otherSide = lakersSide === "home" ? "away" : "home";
          const fromHome = (p: number) => lakersSide === "home" ? p : 1 - p;
          const seasonMonth = game.startsAt.slice(0, 7);
          const rating = season?.trends.filter((trend) => trend.month <= seasonMonth && trend.netRating !== null)
            .sort((a, b) => b.month.localeCompare(a.month))[0]?.netRating ?? null;
          const netRating = lakersSide === "home" ? (rating ?? 0) : -(rating ?? 0);
          const prior = winProbability({ margin: 0, secondsLeft: 2880, possession: null, netRating });
          const current = currentProbability(game, netRating);
          const points = [{ elapsed: 0, probability: fromHome(prior) },
            ...series(plays, netRating).map(({ elapsed, probability }) => ({ elapsed, probability: fromHome(probability) }))];
          const last = points.at(-1);
          if (current !== null && game.period !== null && game.clock !== null) {
            const { elapsed } = gameTime(game.period, game.clock);
            if (!last || elapsed >= last.elapsed) points.push({ elapsed, probability: fromHome(current) });
          }
          const latestProbability = (points.at(-1) ?? points[0])?.probability ?? 0.5;
          const percent = Math.round(latestProbability * 100);
          const top = swings(plays, 5, netRating);
          const lakers = game[lakersSide].abbreviation;
          const opponent = game[otherSide].abbreviation;
          return (
            <>
              <div className="live-prob-numbers">
                <BigNumber value={`${percent}%`} label={lakers} />
                <BigNumber value={`${100 - percent}%`} label={opponent} tone="gold" />
              </div>
              {points.length > 1
                ? <ProbabilityChart points={points} lakers={lakers} opponent={opponent} />
                : <p className="live-empty">Waiting for a score and clock.</p>}
              {rating === null ? <p className="live-fresh">Season net rating unavailable. Using league-average strength.</p> : null}
              <h3 className="live-prob-swings">What swung it</h3>
              {top.length === 0 ? <p className="live-empty">No swings yet.</p> : (
                <ol className="live-plays" aria-label="What swung it">
                  {top.map(({ play, change }) => {
                    const lakersChange = lakersSide === "home" ? change : -change;
                    return (
                      <li className="live-play live-prob-row" key={play.id}>
                        <span className="live-play-time">{periodLabel(play.period)} {formatClock(play.clock)}</span>
                        <span className="live-play-text">{/[.!?]$/.test(play.description) ? play.description : `${play.description}.`}</span>
                        <strong data-favors={lakersChange > 0 ? "lakers" : "opponent"} aria-label={`${swingSize(lakersChange)} for ${lakers}`}>
                          {swingSize(lakersChange)}
                        </strong>
                      </li>
                    );
                  })}
                </ol>
              )}
            </>
          );
        }}
      </DetailState>
    </Card>
  );
}
