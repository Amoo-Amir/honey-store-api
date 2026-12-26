const cartService = require("../services/cart.service");

async function getCart(req, res) {
  const cart = await cartService.getCart(req.user.sub);

  return res.status(200).json({
    status: "success",
    data: { cart },
  });
}

async function addItem(req, res) {
  const cart = await cartService.addItem(req.user.sub, req.body);

  return res.status(200).json({
    status: "success",
    message: "Item added to cart successfully",
    data: { cart },
  });
}

async function updateItem(req, res) {
  const cart = await cartService.updateItem(
    req.user.sub,
    req.params.itemId,
    req.body.quantity,
  );

  return res.status(200).json({
    status: "success",
    message: "Cart item updated successfully",
    data: { cart },
  });
}

async function removeItem(req, res) {
  const cart = await cartService.removeItem(req.user.sub, req.params.itemId);

  return res.status(200).json({
    status: "success",
    message: "Item removed from cart successfully",
    data: { cart },
  });
}

async function clearCart(req, res) {
  const cart = await cartService.clearCart(req.user.sub);

  return res.status(200).json({
    status: "success",
    message: "Cart cleared successfully",
    data: { cart },
  });
}

module.exports = {
  getCart,
  addItem,
  updateItem,
  removeItem,
  clearCart,
};
