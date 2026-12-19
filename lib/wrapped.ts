// The numbers behind "2026, wrapped", all read from data the site already
// has: the GitHub contributions fetched for Proof of work, the projects list
// (first-commit dates) and the work history. Nothing here is typed in by hand.

import { levelScale, sliceRange, type ContributionData } from "./contributions";
import { projects } from "./projects-data";
import { experience } from "./experience";

export type WrappedCode = {
  total: number;
  activeDays: number;
  streak: number;
  busiest: { date: string; count: number } | null;
  /** one level (0 to 4) per day from 1 January, in order */
  levels: number[];
  /** weekday of 1 January, 0 = Sunday, to lay the days out in columns */
  offset: number;
};

export type Wrapped = {
  year: number;
  code: WrappedCode | null;
  started: { title: string; slug: string; month: string }[];
  worked: { name: string; role: string }[];
};

const MONTH = (iso: string) =>
  new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, 1)).toLocaleString("en", { month: "short", timeZone: "UTC" });

export function wrapYear(year: number, contributions: ContributionData | null): Wrapped {
  let code: WrappedCode | null = null;
  if (contributions && +contributions.start.slice(0, 4) <= year && +contributions.today.slice(0, 4) >= year) {
    const days = sliceRange(contributions, year);
    let total = 0;
    let activeDays = 0;
    let streak = 0;
    let run = 0;
    let busiest: WrappedCode["busiest"] = null;
    for (const d of days) {
      total += d.count;
      if (d.count > 0) {
        activeDays++;
        run++;
        streak = Math.max(streak, run);
      } else run = 0;
      if (d.count > 0 && (!busiest || d.count > busiest.count)) busiest = d;
    }
    const level = levelScale(days);
    code = {
      total,
      activeDays,
      streak,
      busiest,
      levels: days.map((d) => level(d.count)),
      offset: new Date(Date.UTC(year, 0, 1)).getUTCDay(),
    };
    if (total === 0) code = null;
  }

  const started = projects
    .filter((p) => p.detail?.created.startsWith(String(year)))
    .sort((a, b) => (a.detail!.created < b.detail!.created ? -1 : 1))
    .map((p) => ({ title: p.title, slug: p.slug, month: MONTH(p.detail!.created) }));

  const worked = experience
    .filter((c) => c.content.some((r) => r.dates?.includes(String(year))))
    .map((c) => {
      const role = c.content.find((r) => r.dates?.includes(String(year)))!;
      return { name: c.title, role: role.type ?? "" };
    });

  return { year, code, started, worked };
}
