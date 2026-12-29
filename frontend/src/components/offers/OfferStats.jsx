
import {
  TicketPercent,
  CheckCircle2,
  Clock,
  TrendingUp,
} from "lucide-react";

export default function OfferStats({ offers = [] }) {
  const totalOffers = offers.length;

  const activeOffers = offers.filter(
    (offer) => offer.status === "Active"
  ).length;

  const expiredOffers = offers.filter(
    (offer) => offer.status === "Expired"
  ).length;

  const totalUsage = offers.reduce(
    (total, offer) => total + Number(offer.usedCount || 0),
    0
  );

  const stats = [
    {
      label: "Total Offers",
      value: totalOffers,
      icon: TicketPercent,
      color: "blue",
      description: "All created coupons",
    },
    {
      label: "Active Offers",
      value: activeOffers,
      icon: CheckCircle2,
      color: "green",
      description: "Currently active coupons",
    },
    {
      label: "Expired Offers",
      value: expiredOffers,
      icon: Clock,
      color: "orange",
      description: "Coupons past expiry date",
    },
    {
      label: "Total Coupon Usage",
      value: totalUsage.toLocaleString("en-IN"),
      icon: TrendingUp,
      color: "purple",
      description: "Total coupon redemptions",
    },
  ];

  return (
    <div className="offer-stats-grid">
      {stats.map((stat) => {
        const Icon = stat.icon;

        return (
          <div className="offer-stat-card" key={stat.label}>
            <div className="offer-stat-content">
              <p>{stat.label}</p>

              <h3>{stat.value}</h3>

              <span>{stat.description}</span>
            </div>

            <div className={`offer-stat-icon ${stat.color}`}>
              <Icon size={22} strokeWidth={1.8} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
