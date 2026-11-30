import { useEffect, useMemo, useRef, useState } from "react";
import type { GameResponse } from "../../../contract/routes";
import type { InjuryReport } from "../../../contract/types";
import { useInjuries } from "../../../data/client";
import { Card, Chip } from "../../../design";
import { injuryAlerts, newAlerts, playAlerts, type Alert } from "../../../model/alerts";
import { formatClock, formatTime, periodLabel } from "../format";
import { DetailState, Updated } from "../freshness";
import type { LivePanelProps } from "../panels";
import "./alerts.css";

const labels = { run: "Run", clutch: "Clutch", heater: "Heater", injury: "Injury" };
const tones = { run: "gold", clutch: "purple", heater: "good", injury: "bad" } as const;

function useAlertFeed(detail: GameResponse, enabled: boolean) {
  const injuries = useInjuries();
  const [feed, setFeed] = useState<Alert[]>([]);
  const seen = useRef(new Set<string>());
  const hasPlays = useRef(false);
  const previousReports = useRef(new Map<string, InjuryReport>());
  const { game, plays } = detail;
  const home = game.home.abbreviation;
  const away = game.away.abbreviation;
  const fromPlays = useMemo(() => playAlerts(plays, { home, away }), [plays, home, away]);

  useEffect(() => {
    const changes: Alert[] = [];
    if (injuries.data) {
      const previous = previousReports.current;
      const reports = injuries.data.reports.filter((report) =>
        report.team.abbreviation === home || report.team.abbreviation === away);
      changes.push(...injuryAlerts([...previous.values()], reports));
      for (const report of reports) {
        const key = JSON.stringify([report.team.id, report.player.id]);
        const prior = previous.get(key);
        if (report.status !== null && (!prior || report.updatedAt >= prior.updatedAt)) previous.set(key, report);
      }
    }

    const freshPlays = newAlerts(fromPlays, seen.current);
    const freshInjuries = newAlerts(changes, seen.current);
    const fresh = [...freshPlays, ...freshInjuries];
    for (const { id } of fresh) seen.current.add(id);
    if (fresh.length) setFeed((current) => [...fresh].reverse().concat(current));
    const forBrowser = hasPlays.current ? fresh : freshInjuries;
    hasPlays.current = true;

    if (!enabled || typeof Notification === "undefined" || Notification.permission !== "granted") return;
    for (const { message, kind } of forBrowser) {
      try {
        new Notification(`Lakers · ${labels[kind]}`, { body: message });
      } catch {
        // Some browsers expose the API but disallow notifications from a page.
        break;
      }
    }
  }, [away, enabled, fromPlays, home, injuries.data]);

  return { feed, injuries };
}

function AlertFeed({ detail, enabled }: { detail: GameResponse; enabled: boolean }) {
  const { feed, injuries } = useAlertFeed(detail, enabled);
  return (
    <>
      <div aria-live="polite" aria-relevant="additions text">
        {feed.length === 0 ? <p className="live-empty">No alerts yet.</p> : (
          <ol className="live-plays" aria-label="Smart alerts">
            {feed.map((alert) => (
              <li className="live-play live-alert-row" key={alert.id}>
                <span className="live-play-time">
                  {alert.kind === "injury" ? formatTime(alert.updatedAt)
                    : `${periodLabel(alert.play.period)} ${formatClock(alert.play.clock)}`}
                </span>
                <span className="live-play-text">{alert.message}</span>
                <Chip tone={tones[alert.kind]}>{labels[alert.kind]}</Chip>
              </li>
            ))}
          </ol>
        )}
      </div>
      {injuries.data ? <div className="live-alert-injuries">
        <span>Injury report</span>
        <Updated data={injuries.data} error={injuries.error} />
      </div> : (
        <p className="live-fresh">
          {injuries.error ? `Couldn't load injuries: ${injuries.error.message}. Retrying.` : "Loading injury report…"}
        </p>
      )}
    </>
  );
}

export function AlertsPanel(props: LivePanelProps) {
  const [enabled, setEnabled] = useState(false);
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState("");
  const supported = typeof Notification !== "undefined";

  async function toggle(checked: boolean) {
    if (!checked) {
      setEnabled(false);
      setFeedback("");
      return;
    }
    if (!supported) return;
    setPending(true);
    try {
      const permission = await Notification.requestPermission();
      setEnabled(permission === "granted");
      setFeedback(permission === "granted" ? "Notifications on while Live is open." : "Browser permission was not granted.");
    } catch {
      setFeedback("Browser notifications are unavailable.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Card title="Smart alerts">
      <DetailState {...props} what="smart alerts">
        {(detail) => (
          <>
            <label className="live-alert-toggle">
              <input type="checkbox" checked={enabled} disabled={!supported || pending}
                onChange={(event) => { void toggle(event.currentTarget.checked); }} />
              Browser notifications
            </label>
            <p className="live-fresh" role="status">
              {!supported ? "This browser does not support notifications." : feedback}
            </p>
            <AlertFeed key={detail.game.id} detail={detail} enabled={enabled} />
          </>
        )}
      </DetailState>
    </Card>
  );
}
