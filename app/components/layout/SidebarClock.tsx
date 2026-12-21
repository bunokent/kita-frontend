import { useEffect, useState } from "react";
import { CalendarDays } from "lucide-react";

const DATE_FORMAT = new Intl.DateTimeFormat("en-PH", {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
});
const TIME_FORMAT = new Intl.DateTimeFormat("en-PH", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});
const FULL_FORMAT = new Intl.DateTimeFormat("en-PH", {
  dateStyle: "full",
  timeStyle: "short",
});

function timeParts(now: Date) {
  const parts = TIME_FORMAT.formatToParts(now);
  return {
    hour: parts.find((part) => part.type === "hour")?.value ?? "",
    minute: parts.find((part) => part.type === "minute")?.value ?? "",
    dayPeriod: parts.find((part) => part.type === "dayPeriod")?.value ?? "",
  };
}

/** Wake just after the next minute so the displayed time never lags. */
function millisecondsToNextMinute(now: Date): number {
  return (60 - now.getSeconds()) * 1000 - now.getMilliseconds() + 30;
}

/** The sidebar's closing note: today's date and the current local time. */
export function SidebarClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let timer = 0;
    const schedule = () => {
      timer = window.setTimeout(() => {
        const current = new Date();
        setNow(current);
        schedule();
      }, millisecondsToNextMinute(new Date()));
    };
    schedule();
    return () => window.clearTimeout(timer);
  }, []);

  const { hour, minute, dayPeriod } = timeParts(now);
  const dateLabel = DATE_FORMAT.format(now);

  return (
    <div className="rounded-control bg-white/[0.06] px-4 py-3.5">
      <div className="flex items-center gap-1.5 text-[12px] font-medium text-white/55">
        <CalendarDays size={13} aria-hidden="true" />
        <span className="truncate">{dateLabel}</span>
      </div>
      <time
        dateTime={now.toISOString()}
        aria-label={FULL_FORMAT.format(now)}
        className="mt-1.5 flex items-baseline gap-1.5 font-display text-[1.8rem] font-bold leading-none tracking-[-0.03em] text-white tabular-nums"
      >
        <span>
          {hour}:{minute}
        </span>
        <span className="text-[12px] font-semibold tracking-normal text-white/50">
          {dayPeriod}
        </span>
      </time>
    </div>
  );
}
