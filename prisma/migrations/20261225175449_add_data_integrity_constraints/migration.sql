-- ProductVariant constraints
ALTER TABLE "ProductVariant"
ADD CONSTRAINT "ProductVariant_price_positive"
CHECK ("price" > 0);

ALTER TABLE "ProductVariant"
ADD CONSTRAINT "ProductVariant_stock_nonnegative"
CHECK ("stockQuantity" >= 0);

ALTER TABLE "ProductVariant"
ADD CONSTRAINT "ProductVariant_reserved_stock_valid"
CHECK (
    "reservedQuantity" >= 0
    AND "reservedQuantity" <= "stockQuantity"
);

-- CartItem constraints
ALTER TABLE "CartItem"
ADD CONSTRAINT "CartItem_quantity_positive"
CHECK ("quantity" > 0);

-- Order constraints
ALTER TABLE "Order"
ADD CONSTRAINT "Order_totalAmount_positive"
CHECK ("totalAmount" > 0);

-- OrderItem constraints
ALTER TABLE "OrderItem"
ADD CONSTRAINT "OrderItem_unitPrice_positive"
CHECK ("unitPrice" > 0);

ALTER TABLE "OrderItem"
ADD CONSTRAINT "OrderItem_quantity_positive"
CHECK ("quantity" > 0);

ALTER TABLE "OrderItem"
ADD CONSTRAINT "OrderItem_subtotal_valid"
CHECK (
    "subtotal" > 0
    AND "subtotal"::BIGINT = "unitPrice"::BIGINT * "quantity"::BIGINT
);

-- Payment constraints
ALTER TABLE "Payment"
ADD CONSTRAINT "Payment_amount_positive"
CHECK ("amount" > 0);
