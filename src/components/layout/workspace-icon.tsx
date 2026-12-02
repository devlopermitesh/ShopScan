import type { SVGProps } from "react";

const paths = {
  overview: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  store:
    "M3 9h18l-2-5H5L3 9Zm1 0v3a2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0V9M5 14v6h14v-6M9 20v-4h6v4",
  qr: "M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zM13 13h3v3h-3zM19 13h2M19 17h2v4h-4M13 19v2",
  settings:
    "M10 3h4l.6 2.5 2 .9 2.2-1.3 2.8 2.8-1.3 2.2.9 2-1.1 2.9-2.2.4-1.1 2.1.5 2.4-3.4 1.4-1.8-1.8h-2.2l-1.7 1.8L5 19.7l.5-2.4-1.1-2.1-2.2-.4L2 11.1l2.1-1 .5-2.2-.8-1.9 2.8-2 2 1.3zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  plus: "M12 5v14M5 12h14",
  download: "M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4",
  calendar: "M4 5h16v15H4zM8 3v5m8-5v5M4 10h16",
  search: "M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm-2 4 6 6",
  chevron: "m9 6 6 6-6 6",
  trend: "m3 17 6-6 4 4 7-8m-5 0h5v5",
  channel: "M3 10v4h4l7 4V6l-7 4H3Zm4 4 2 5m8-8 4-2m-4 6 4 2",
  copy: "M7 7h12v14H7zM15 7V3H3v14h4",
  edit: "m4 17-1 4 4-1L20 7l-3-3L4 17Zm10-10 3 3",
  refresh: "M20 10a8 8 0 0 0-14-4l-3 3m0-5v5h5m-4 5a8 8 0 0 0 14 4l3-3m0 5v-5h-5",
  compare: "M4 8h16m-4-4 4 4-4 4M20 16H4m4-4-4 4 4 4",
  location: "M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0ZM14 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z",
} as const;

export type WorkspaceIconName = keyof typeof paths;

export function WorkspaceIcon({
  name,
  ...props
}: SVGProps<SVGSVGElement> & { name: WorkspaceIconName }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d={paths[name]} />
    </svg>
  );
}
