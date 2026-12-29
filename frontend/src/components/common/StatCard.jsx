import {
  Store,
  GitBranch,
  Users,
  ShoppingBag,
  IndianRupee,
  TrendingUp,
} from "lucide-react";

const icons = {
  store: Store,
  branches: GitBranch,
  users: Users,
  orders: ShoppingBag,
  revenue: IndianRupee,
  growth: TrendingUp,
};

export default function StatCard({
  title,
  value,
  change,
  icon = "store",
}) {
  const Icon = icons[icon] || Store;

  return (
    <div className="stat-card">
      <div className="stat-card-top">
        <div>
          <p>{title}</p>
          <h2>{value}</h2>
        </div>

        <div className="stat-icon">
          <Icon size={23} />
        </div>
      </div>

      {change && (
        <div className="stat-change">
          <TrendingUp size={15} />
          {change}
        </div>
      )}
    </div>
  );
}