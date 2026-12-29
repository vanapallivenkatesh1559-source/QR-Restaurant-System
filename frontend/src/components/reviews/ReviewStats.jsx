
import {
  MessageSquare,
  Star,
  ThumbsUp,
  ThumbsDown,
} from "lucide-react";

const ReviewStats = ({ reviews = [] }) => {
  const totalReviews = reviews.length;

  const averageRating =
    totalReviews > 0
      ? (
          reviews.reduce(
            (total, review) => total + Number(review.rating || 0),
            0
          ) / totalReviews
        ).toFixed(1)
      : "0.0";

  const positiveReviews = reviews.filter(
    (review) => Number(review.rating) >= 4
  ).length;

  const negativeReviews = reviews.filter(
    (review) =>
      Number(review.rating) >= 1 &&
      Number(review.rating) <= 2
  ).length;

  const stats = [
    {
      title: "Total Reviews",
      value: totalReviews.toLocaleString("en-IN"),
      icon: MessageSquare,
      color: "blue",
      description: "Customer feedback received",
    },
    {
      title: "Average Rating",
      value: `${averageRating} / 5`,
      icon: Star,
      color: "orange",
      description: "Overall customer rating",
    },
    {
      title: "Positive Reviews",
      value: positiveReviews.toLocaleString("en-IN"),
      icon: ThumbsUp,
      color: "green",
      description: "Customers rated 4–5 stars",
    },
    {
      title: "Negative Reviews",
      value: negativeReviews.toLocaleString("en-IN"),
      icon: ThumbsDown,
      color: "red",
      description: "Customers rated 1–2 stars",
    },
  ];

  return (
    <div className="review-stats-grid">
      {stats.map((stat) => {
        const Icon = stat.icon;

        return (
          <div className="review-stat-card" key={stat.title}>
            <div className="review-stat-top">
              <div className="review-stat-content">
                <p className="review-stat-title">
                  {stat.title}
                </p>

                <h3 className="review-stat-value">
                  {stat.value}
                </h3>
              </div>

              <div
                className={`review-stat-icon ${stat.color}`}
              >
                <Icon size={21} strokeWidth={1.9} />
              </div>
            </div>

            <p className="review-stat-description">
              {stat.description}
            </p>
          </div>
        );
      })}
    </div>
  );
};

export { ReviewStats };
