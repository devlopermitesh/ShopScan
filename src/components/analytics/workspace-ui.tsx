import type { ReactNode, CSSProperties } from "react";
import Link from "next/link";
import { WorkspaceIcon, type WorkspaceIconName } from "@/components/layout/workspace-icon";
import { analyticsHref, type AnalyticsUrlState } from "@/features/analytics/tokens";
import { businessDayCount, addBusinessDays } from "@/features/analytics/date-range";
import type { Period } from "@/features/analytics/types";

const formatter = new Intl.NumberFormat("en-IN");
const decimal = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 1 });
const day = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

export const numberLabel = (count: number) => formatter.format(count);
export const decimalLabel = (count: number) => decimal.format(count);
export const ratio = (value: number, total: number) => (total ? (100 * value) / total : 0);
export const percentLabel = (value: number) => `${decimalLabel(value)}%`;
export const daysInPeriod = (period: Period) => Math.max(1, businessDayCount(period));
export const dateLabel = (date: string) => day.format(new Date(`${date}T00:00:00Z`));

export function periodLabel(period: Period) {
  const last = addBusinessDays(period.to, -1);
  return `${dateLabel(period.from)}${period.from === last ? "" : ` – ${dateLabel(last)}`} · IST`;
}

export function WorkspaceHeading({
  title,
  description,
  actions,
  badge,
  icon,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  badge?: ReactNode;
  icon?: WorkspaceIconName;
}) {
  return (
    <div className="workspace-heading">
      <div className="workspace-inline items-start">
        {icon && (
          <span className="workspace-icon-box">
            <WorkspaceIcon name={icon} />
          </span>
        )}
        <div>
          <div className="workspace-inline">
            <h1 className="workspace-title">{title}</h1>
            {badge}
          </div>
          {description && <p className="workspace-description">{description}</p>}
        </div>
      </div>
      {actions && <div className="workspace-actions">{actions}</div>}
    </div>
  );
}

export function TrendPill({ value }: { value: number }) {
  return (
    <span
      className={`workspace-pill${value > 0 ? " workspace-pill-positive" : value < 0 ? " workspace-pill-negative" : ""}`}
    >
      {value > 0 && <WorkspaceIcon name="trend" width="13" height="13" />}
      {value > 0 ? "+" : ""}
      {percentLabel(value)}
    </span>
  );
}

export function WorkspaceNotice({
  children,
  error = false,
}: {
  children: ReactNode;
  error?: boolean;
}) {
  return (
    <div
      className="workspace-card workspace-pad workspace-description"
      role={error ? "alert" : undefined}
    >
      {children}
    </div>
  );
}

export function WorkspaceButtonLink({
  href,
  icon,
  children,
  primary = false,
}: {
  href: string;
  icon?: WorkspaceIconName;
  children: ReactNode;
  primary?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`workspace-button workspace-button-${primary ? "primary" : "secondary"}`}
    >
      {icon && <WorkspaceIcon name={icon} />}
      {children}
    </Link>
  );
}

export function ExportCsv({
  state,
  children = "Export CSV",
}: {
  state: AnalyticsUrlState;
  children?: ReactNode;
}) {
  return (
    <a
      className="workspace-button workspace-button-secondary"
      href={analyticsHref("/api/v1/reports/export", state)}
    >
      <WorkspaceIcon name="download" />
      {children}
    </a>
  );
}

export function VolumeBar({ value, color }: { value: number; color?: string }) {
  return (
    <span className="workspace-meter" aria-hidden="true">
      <span
        className="workspace-meter-fill"
        style={
          {
            width: `${Math.max(0, Math.min(value, 100))}%`,
            "--meter-color": color,
          } as CSSProperties
        }
      />
    </span>
  );
}
