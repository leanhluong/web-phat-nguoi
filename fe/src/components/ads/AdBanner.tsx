type AdBannerProps = {
  slot: string;
  format: "leaderboard" | "banner" | "rectangle" | "in-article";
  label?: string;
};

export function AdBanner({ slot, format, label = "Vị trí quảng cáo" }: AdBannerProps) {
  return (
    <div className={`ad-banner ad-banner--${format}`} data-ad-slot={slot}>
      {label} · {format} · {slot}
    </div>
  );
}
