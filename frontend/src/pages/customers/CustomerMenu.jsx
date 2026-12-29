
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
  Search,
  ShoppingBag,
  Plus,
  Minus,
  Utensils,
  X,
  MapPin,
} from "lucide-react";

import { getPublicMenu } from "../../services/qrCodeService";
import "./CustomerMenu.css";

const EMPTY_MENU = [];

export default function CustomerMenu() {
  const navigate = useNavigate();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const qrToken = params.get("qr") || "";
  const requestedTableNumber = params.get("table") || "";

  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [cartState, setCartState] = useState(() => ({
    token: qrToken,
    items: [],
  }));
  const [showCart, setShowCart] = useState(false);
  const [menuResult, setMenuResult] = useState(() => ({
    token: qrToken,
    status: qrToken ? "loading" : "error",
    data: null,
    error: "This menu link is missing its QR code token. Please scan the table QR code again.",
  }));

  useEffect(() => {
    let isCurrentRequest = true;

    if (qrToken) {
      getPublicMenu(qrToken)
        .then((data) => {
          if (isCurrentRequest) {
            setMenuResult({
              token: qrToken,
              status: "loaded",
              data,
              error: "",
            });
          }
        })
        .catch((error) => {
          if (isCurrentRequest) {
            setMenuResult({
              token: qrToken,
              status: "error",
              data: null,
              error: error.message || "Unable to load this restaurant menu.",
            });
          }
        });
    }

    return () => {
      isCurrentRequest = false;
    };
  }, [qrToken]);

  const hasCurrentResult = menuResult.token === qrToken;
  const menuData = hasCurrentResult ? menuResult.data : null;
  const isLoading = Boolean(qrToken) &&
    (!hasCurrentResult || menuResult.status === "loading");
  const menuError = !qrToken
    ? "This menu link is missing its QR code token. Please scan the table QR code again."
    : hasCurrentResult && menuResult.status === "error"
      ? menuResult.error
      : "";
  const foods = menuData?.menus || EMPTY_MENU;
  const cart = cartState.token === qrToken ? cartState.items : EMPTY_MENU;
  const setCart = (update) => {
    setCartState((previous) => ({
      token: qrToken,
      items: update(
        previous.token === qrToken ? previous.items : EMPTY_MENU
      ),
    }));
  };
  const restaurantName = menuData?.restaurant?.name || "Restaurant";
  const restaurantId = menuData?.restaurant?.id || "";
  const tableNumber =
    menuData?.table?.tableNumber || requestedTableNumber || "—";
  const categories = ["All", ...new Set(foods.map((food) => food.category))];

  const filteredFoods = foods.filter((food) => {
    const matchesCategory = activeCategory === "All" ||
      food.category === activeCategory;

    const matchesSearch = food.name
      .toLowerCase()
      .includes(search.toLowerCase());

    return matchesCategory && matchesSearch;
  });

  // ADD FOOD TO CART
  const addToCart = (food) => {
    setCart((previous) => {
      const existing = previous.find(
        (item) => item.id === food.id
      );

      if (existing) {
        return previous.map((item) =>
          item.id === food.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...previous, { ...food, quantity: 1 }];
    });
  };

  // UPDATE QUANTITY
  const updateQuantity = (id, change) => {
    setCart((previous) =>
      previous
        .map((item) =>
          item.id === id
            ? { ...item, quantity: item.quantity + change }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  // CART DETAILS
  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const cartTotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  // GO TO CHECKOUT
  const handleCheckout = () => {
    if (cart.length === 0) {
      alert("Please add food items to your cart.");
      return;
    }

    if (!restaurantId) {
      alert(
        "Restaurant information is missing. Please scan the restaurant QR code again."
      );
      return;
    }

    navigate("/checkout", {
      state: {
        cart,
        tableNumber,
        restaurantId,
        qrToken,
      },
    });
  };

  if (isLoading) {
    return (
      <div className="customer-menu-page menu-status">
        <p role="status">Loading restaurant menu...</p>
      </div>
    );
  }

  if (menuError || !menuData) {
    return (
      <div className="customer-menu-page menu-status">
        <div>
          <Utensils size={32} />
          <h1>Menu unavailable</h1>
          <p role="alert">{menuError || "Unable to load this restaurant menu."}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="customer-menu-page">

      {/* HEADER */}
      <header className="menu-header">
        <div className="menu-brand">
          <div className="menu-brand-icon">
            <Utensils size={24} />
          </div>

          <div>
            <h1>{restaurantName}</h1>
            <span>RESTAURANT & KITCHEN</span>
          </div>
        </div>

        <button
          className="menu-cart-button"
          onClick={() => setShowCart(true)}
        >
          <ShoppingBag size={19} />
          <span>Cart</span>
          <strong>{cartCount}</strong>
        </button>
      </header>

      {/* MAIN MENU */}
      <main className="menu-main">

        {/* WELCOME SECTION */}
        <section className="menu-welcome">
          <div>
            <span className="menu-label">
              WELCOME TO {restaurantName.toUpperCase()}
            </span>

            <h2>
              Delicious food, <br />
              made with love.
            </h2>

            <p>
              Explore our menu and order your favourite dishes.
            </p>
          </div>

          <div className="menu-table-info">
            <MapPin size={18} />

            <div>
              <small>YOUR TABLE</small>
              <strong>{tableNumber}</strong>
            </div>
          </div>
        </section>

        {/* FOOD MENU */}
        <section className="menu-section">
          <div className="menu-section-heading">
            <div>
              <span className="menu-label">OUR MENU</span>
              <h2>Explore our food</h2>
            </div>
          </div>

          {/* SEARCH */}
          <div className="menu-search">
            <Search size={19} />

            <input
              type="text"
              placeholder="Search your favourite food..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />

            {search && (
              <button onClick={() => setSearch("")}>
                <X size={17} />
              </button>
            )}
          </div>

          {/* CATEGORIES */}
          <div className="menu-categories">
            {categories.map((category) => (
              <button
                key={category}
                className={
                  activeCategory === category ? "active" : ""
                }
                onClick={() => setActiveCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>

          {/* FOOD CARDS */}
          <div className="menu-food-grid">
            {filteredFoods.map((food) => {
              const cartItem = cart.find(
                (item) => item.id === food.id
              );

              return (
                <article
                  className="menu-food-card"
                  key={food.id}
                >
                  <div className="menu-food-image">
                    {food.image ? (
                      <img src={food.image} alt={food.name} />
                    ) : (
                      <div className="menu-food-image-placeholder">
                        <Utensils size={32} />
                      </div>
                    )}
                  </div>

                  <div className="menu-food-content">
                    <span className="menu-food-category">
                      {food.category}
                    </span>

                    <h3>{food.name}</h3>

                    <p>{food.description || "Freshly prepared by our kitchen."}</p>

                    <div className="menu-food-footer">
                      <strong>₹{food.price}</strong>

                      {cartItem ? (
                        <div className="menu-quantity-control">
                          <button
                            onClick={() =>
                              updateQuantity(food.id, -1)
                            }
                            aria-label={`Remove one ${food.name}`}
                          >
                            <Minus size={15} />
                          </button>

                          <span>{cartItem.quantity}</span>

                          <button
                            onClick={() => addToCart(food)}
                            aria-label={`Add one ${food.name}`}
                          >
                            <Plus size={15} />
                          </button>
                        </div>
                      ) : (
                        <button
                          className="menu-add-button"
                          onClick={() => addToCart(food)}
                        >
                          <Plus size={16} />
                          Add
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {filteredFoods.length === 0 && (
            <div className="menu-empty">
              No food items found.
            </div>
          )}
        </section>
      </main>

      {/* SHOPPING CART */}
      {showCart && (
        <div
          className="menu-cart-overlay"
          onClick={() => setShowCart(false)}
        >
          <div
            className="menu-cart-panel"
            onClick={(event) => event.stopPropagation()}
          >

            {/* CART HEADER */}
            <div className="menu-cart-heading">
              <div>
                <span className="menu-label">YOUR ORDER</span>
                <h2>Shopping Cart</h2>
              </div>

              <button onClick={() => setShowCart(false)}>
                <X size={22} />
              </button>
            </div>

            {/* CART ITEMS */}
            <div className="menu-cart-items">
              {cart.length === 0 ? (
                <p className="menu-empty">
                  Your cart is empty.
                </p>
              ) : (
                cart.map((item) => (
                  <div
                    className="menu-cart-item"
                    key={item.id}
                  >
                    <div>
                      <strong>{item.name}</strong>

                      <span>
                        ₹{item.price} × {item.quantity}
                      </span>
                    </div>

                    <div className="menu-quantity-control">
                      <button
                        onClick={() =>
                          updateQuantity(item.id, -1)
                        }
                      >
                        <Minus size={14} />
                      </button>

                      <span>{item.quantity}</span>

                      <button
                        onClick={() => addToCart(item)}
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* CART TOTAL */}
            <div className="menu-cart-bottom">
              <div className="menu-cart-total">
                <span>Total Amount</span>
                <strong>₹{cartTotal}</strong>
              </div>

              <button
                className="menu-checkout-button"
                disabled={cart.length === 0}
                onClick={handleCheckout}
              >
                Continue to Checkout
              </button>

              <small>
                Table {tableNumber}
              </small>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
