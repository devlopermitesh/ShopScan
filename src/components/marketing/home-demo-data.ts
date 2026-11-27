const channels = {
  Instagram: "var(--color-channel-ig)",
  "Google Reviews": "var(--color-channel-google)",
  "Website Catalog": "var(--color-channel-web)",
  Facebook: "var(--color-channel-fb)",
} as const;

export const demoPeriods = ["30 Days", "7 Days", "Today"] as const;
export type DemoPeriod = (typeof demoPeriods)[number];

type Outlet = {
  name: string;
  location: string;
  channel: keyof typeof channels;
  stats: Record<DemoPeriod, [scans: number, channelScans: number, growth: number]>;
};

const outlets: Outlet[] = [
  {
    name: "Store Mumbai",
    location: "Bandra West",
    channel: "Instagram",
    stats: { "30 Days": [1284, 412, 18.4], "7 Days": [326, 126, 14.2], Today: [46, 19, 9.5] },
  },
  {
    name: "Store Navi Mumbai",
    location: "Vashi",
    channel: "Google Reviews",
    stats: { "30 Days": [962, 356, 9.1], "7 Days": [285, 106, 12.4], Today: [52, 21, 13] },
  },
  {
    name: "Store Bengaluru",
    location: "Indiranagar",
    channel: "Website Catalog",
    stats: { "30 Days": [871, 298, 12], "7 Days": [249, 94, 7.2], Today: [32, 14, 6.7] },
  },
  {
    name: "Store Thane",
    location: "Thane West",
    channel: "Facebook",
    stats: { "30 Days": [640, 210, 5.4], "7 Days": [213, 80, 8.7], Today: [38, 17, 11.8] },
  },
];

export function getDemoOutlets(period: DemoPeriod) {
  return outlets
    .map(({ name, location, channel, stats }) => {
      const [scans, channelScans, growth] = stats[period];
      return {
        name,
        location,
        channel,
        color: channels[channel],
        scans,
        channelScans,
        growth: `+${growth.toFixed(1)}%`,
      };
    })
    .sort((first, second) => second.scans - first.scans);
}

export const formatDemoScans = new Intl.NumberFormat("en-IN").format;
