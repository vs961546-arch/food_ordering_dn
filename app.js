/* Food Ordering and Delivery System - frontend logic.
 * Talks to the Flask backend on the same origin (no CORS needed).
 * The frontend never touches the database and never sees any
 * password - it only calls the HTTP API. */

let menuItems = [];                 // last menu loaded from the API
const cart = new Map();             // item_id -> { item_id, name, price, quantity }
const wishlist = new Map();         // item_id -> menu item

// ---------------------------------------------------------------- menu
async function loadMenu() {
  try {
    const response = await fetch("/api/food");
    if (!response.ok) throw new Error("HTTP " + response.status);
    menuItems = await response.json();
    renderMenu();
  } catch (err) {
    // The backend is down or unreachable - say so instead of
    // leaving the menu silently empty.
    showMessage("Could not load the menu - is the backend running " +
                "on http://127.0.0.1:5000 ?", true);
  }
}

function renderMenu() {
  const menu = document.getElementById("menu");
  menu.innerHTML = "";
  for (const item of menuItems) {
    const card = document.createElement("div");
    card.className = "dish" + (item.is_available ? "" : " unavailable");

    const img = document.createElement("img");
    img.src = item.image;
    img.alt = item.name;
    img.loading = "lazy";

    const name = document.createElement("h3");
    name.textContent = item.name;

    const price = document.createElement("span");
    price.className = "price";
    price.textContent = "₹" + item.price.toFixed(2);   // rupee sign

    card.append(img, name, price);
    if (!item.is_available) {
      const availability = document.createElement("p");
      availability.className = "availability";
      availability.textContent = availabilityText(item);
      card.appendChild(availability);
    }

    const button = document.createElement("button");
    button.type = "button";
    button.className = "wishlist-toggle";
    button.dataset.wishlist = item.item_id;
    button.setAttribute("aria-pressed", wishlist.has(item.item_id));
    button.setAttribute("aria-label", wishlist.has(item.item_id)
      ? "Remove " + item.name + " from wishlist"
      : "Add " + item.name + " to wishlist");
    button.textContent = wishlist.has(item.item_id) ? "♥" : "♡";

    const actions = document.createElement("div");
    actions.className = "dish-actions";
    const cartButton = document.createElement("button");
    cartButton.type = "button";
    cartButton.className = "cart-add";
    if (item.is_available) {
      cartButton.textContent = "Add to cart";
      cartButton.dataset.add = item.item_id;
    } else {
      cartButton.textContent = "Out of stock";
      cartButton.disabled = true;
    }

    actions.append(cartButton, button);
    card.appendChild(actions);
    menu.appendChild(card);
  }
}

function availabilityText(item) {
  if (item.expected_available_date) {
    return "Expected back: " + item.expected_available_date;
  }
  return "Restock date not available";
}

// One listener handles the menu's cart and wishlist buttons.
document.getElementById("menu").addEventListener("click", (event) => {
  const cartButton = event.target.closest("button[data-add]");
  if (cartButton) {
    const item = menuItems.find((i) => i.item_id === Number(cartButton.dataset.add));
    if (item) addToCart(item);
    return;
  }

  const wishlistButton = event.target.closest("button[data-wishlist]");
  if (!wishlistButton) return;
  const item = menuItems.find((i) => i.item_id === Number(wishlistButton.dataset.wishlist));
  if (item) toggleWishlist(item);
});

function toggleWishlist(item) {
  if (wishlist.has(item.item_id)) {
    wishlist.delete(item.item_id);
  } else {
    wishlist.set(item.item_id, item);
  }
  renderMenu();
  renderWishlist();
}

function renderWishlist() {
  const list = document.getElementById("wishlist");
  const emptyMessage = document.getElementById("wishlist-empty");
  list.innerHTML = "";
  emptyMessage.hidden = wishlist.size > 0;

  for (const item of wishlist.values()) {
    const row = document.createElement("li");
    const name = document.createElement("span");
    name.textContent = item.name + " - ₹" + item.price.toFixed(2) +
      (item.is_available ? "" : " · Out of stock · " + availabilityText(item));

    const actions = document.createElement("span");
    actions.className = "wishlist-actions";
    const addButton = document.createElement("button");
    addButton.type = "button";
    addButton.textContent = "Add to cart";
    addButton.dataset.wishlistAdd = item.item_id;
    addButton.disabled = !item.is_available;

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.textContent = "Remove";
    removeButton.dataset.wishlistRemove = item.item_id;

    actions.append(addButton, removeButton);
    row.append(name, actions);
    list.appendChild(row);
  }
}

document.getElementById("wishlist").addEventListener("click", (event) => {
  const addButton = event.target.closest("button[data-wishlist-add]");
  if (addButton) {
    const item = wishlist.get(Number(addButton.dataset.wishlistAdd));
    if (item && item.is_available) addToCart(item);
    return;
  }

  const removeButton = event.target.closest("button[data-wishlist-remove]");
  if (removeButton) {
    wishlist.delete(Number(removeButton.dataset.wishlistRemove));
    renderMenu();
    renderWishlist();
  }
});

document.querySelectorAll("[data-page]").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".sidebar .nav-link").forEach((navLink) => {
      if (navLink.dataset.page === button.dataset.page) {
        navLink.classList.add("active");
      } else {
        navLink.classList.remove("active");
      }
    });
    document.querySelectorAll(".page").forEach((page) => {
      page.hidden = page.id !== button.dataset.page;
    });
  });
});

// ---------------------------------------------------------------- cart
function addToCart(item) {
  const inCart = cart.get(item.item_id);
  if (inCart) {
    inCart.quantity += 1;
  } else {
    cart.set(item.item_id, { ...item, quantity: 1 });
  }
  renderCart();
}

function setQuantity(itemId, quantity) {
  if (quantity <= 0) {
    cart.delete(itemId);
  } else {
    cart.get(itemId).quantity = quantity;
  }
  renderCart();
}

function renderCart() {
  const list = document.getElementById("cart");
  list.innerHTML = "";
  let total = 0;
  for (const item of cart.values()) {
    total += item.price * item.quantity;

    const li = document.createElement("li");

    const info = document.createElement("span");
    info.textContent =
      item.name + " × " + item.quantity + " - ₹" +
      (item.price * item.quantity).toFixed(2);

    const controls = document.createElement("span");
    controls.className = "qty";
    const minus = document.createElement("button");
    minus.textContent = "−";
    minus.addEventListener("click", () => setQuantity(item.item_id, item.quantity - 1));
    const plus = document.createElement("button");
    plus.textContent = "+";
    plus.addEventListener("click", () => setQuantity(item.item_id, item.quantity + 1));
    controls.append(minus, plus);

    li.append(info, controls);
    list.appendChild(li);
  }
  document.getElementById("cart-total").textContent =
    "Total: ₹" + total.toFixed(2);
}

// ------------------------------------------------------------ checkout
document.getElementById("checkout-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (cart.size === 0) {
    showMessage("Your cart is empty.", true);
    return;
  }

  const order = {
    customer: {
      name: document.getElementById("cust-name").value.trim(),
      phone: document.getElementById("cust-phone").value.trim(),
      email: document.getElementById("cust-email").value.trim(),
      address: document.getElementById("cust-address").value.trim(),
    },
    items: [...cart.values()].map((item) => ({
      item_id: item.item_id,
      quantity: item.quantity,
    })),
  };

  const button = document.getElementById("place-order");
  button.disabled = true;
  try {
    const response = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(order),
    });
    const data = await response.json();
    if (!response.ok) {
      showMessage("Could not place order: " + (data.error || response.status), true);
    } else {
      showMessage("Order #" + data.order_id + " placed! Total: ₹" +
                  data.total_amount.toFixed(2));
      cart.clear();
      renderCart();
      event.target.reset();
    }
  } catch (err) {
    showMessage("Cannot reach the server: " + err, true);
  } finally {
    button.disabled = false;
  }
});

// -------------------------------------------------------- order lookup
async function lookupOrder() {
  const id = document.getElementById("lookup-id").value;
  const result = document.getElementById("lookup-result");
  if (!id) return;
  const response = await fetch("/api/orders/" + id);
  const data = await response.json();
  if (!response.ok) {
    result.textContent = "Error: " + (data.error || response.status);
  } else {
    result.textContent =
      "Order #" + data.order_id + " - " + data.status + "\n" +
      "Customer: " + data.customer_name + "\n" +
      "Date: " + data.order_date + "\n" +
      data.items.map((i) =>
        i.food_name + " × " + i.quantity + " - ₹" + i.subtotal.toFixed(2)
      ).join("\n") +
      "\nTotal: ₹" + data.total_amount.toFixed(2);
  }
}
document.getElementById("lookup-btn").addEventListener("click", lookupOrder);

// ------------------------------------------------------------- helpers
function showMessage(text, isError) {
  const box = document.getElementById("message");
  box.textContent = text;
  box.className = "message" + (isError ? " error" : "");
  box.hidden = false;
  setTimeout(() => { box.hidden = true; }, 4000);
}

// ---------------------------------------------------------------- start
loadMenu();
renderWishlist();
