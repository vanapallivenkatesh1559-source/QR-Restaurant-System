
import {
  Wallet,
  CheckCircle2,
  Clock,
  XCircle,
} from "lucide-react";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

export default function PaymentStats({ payments = [] }) {
  const totalPayments = payments
    .filter((payment) => payment.paymentStatus === "Paid")
    .reduce((total, payment) => total + Number(payment.amount || 0), 0);

  const successfulPayments = payments.filter(
    (payment) => payment.paymentStatus === "Paid"
  ).length;

  const pendingPayments = payments.filter(
    (payment) => payment.paymentStatus === "Pending"
  ).length;

  const failedPayments = payments.filter(
    (payment) => payment.paymentStatus === "Failed"
  ).length;

  const stats = [
    {
      title: "Total Collected",
      value: formatCurrency(totalPayments),
      count: `${successfulPayments} successful transactions`,
      icon: Wallet,
      color: "blue",
      background: "blue",
    },
    {
      title: "Successful Payments",
      value: successfulPayments,
      count: "Completed transactions",
      icon: CheckCircle2,
      color: "green",
      background: "green",
    },
    {
      title: "Pending Payments",
      value: pendingPayments,
      count: "Awaiting payment",
      icon: Clock,
      color: "orange",
      background: "orange",
    },
    {
      title: "Failed Payments",
      value: failedPayments,
      count: "Unsuccessful transactions",
      icon: XCircle,
      color: "red",
      background: "red",
    },
  ];

  return (
    <div className="payment-stats-grid">
      {stats.map((stat) => {
        const Icon = stat.icon;

        return (
          <div className="payment-stat-card" key={stat.title}>
            <div className="payment-stat-top">
              <div
                className={`payment-stat-icon ${stat.background}`}
              >
                <Icon size={21} strokeWidth={2} />
              </div>
            </div>

            <div className="payment-stat-content">
              <p className="payment-stat-title">
                {stat.title}
              </p>

              <h3 className="payment-stat-value">
                {stat.value}
              </h3>

              <span className={`payment-stat-description ${stat.color}`}>
                {stat.count}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
