import { forwardRef } from "react";

const Receipt = forwardRef(function Receipt({ order }, ref) {
  if (!order) return null;

  const formatDate = (d) =>
    new Date(d).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  return (
    <div
      ref={ref}
      className="bg-white text-gray-900 rounded-xl p-5 text-sm font-mono"
    >
      <div className="text-center mb-4">
        <h2 className="font-bold text-lg">⬛ THE DAILY TABLE</h2>
        <p className="text-xs text-gray-500">Restaurant POS System</p>
        <p className="text-xs text-gray-400 mt-1">
          {formatDate(order.created_at)}
        </p>
        {order.table_no && (
          <p className="text-xs font-semibold mt-1">Table: {order.table_no}</p>
        )}
        <p className="text-xs text-gray-400">
          Order ID: {order.id?.slice(-8).toUpperCase()}
        </p>
      </div>

      <div className="border-t border-b border-dashed border-gray-300 py-3 space-y-1.5">
        {order.items?.map((item, i) => (
          <div key={i} className="flex justify-between text-xs">
            <span className="flex-1">
              {item.name} × {item.quantity}
            </span>
            <span className="font-semibold">₹{item.subtotal.toFixed(2)}</span>
          </div>
        ))}
      </div>

      <div className="py-3 space-y-1 text-xs">
        <div className="flex justify-between text-gray-600">
          <span>Subtotal</span>
          <span>₹{order.subtotal?.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-gray-600">
          <span>Tax ({order.tax_rate}%)</span>
          <span>₹{order.tax?.toFixed(2)}</span>
        </div>
        {order.discount > 0 && (
          <div className="flex justify-between text-green-600">
            <span>Discount</span>
            <span>-₹{order.discount?.toFixed(2)}</span>
          </div>
        )}
        <div className="flex justify-between font-bold text-sm pt-1 border-t border-gray-200">
          <span>TOTAL</span>
          <span>₹{order.total?.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-gray-500">
          <span>Payment</span>
          <span className="uppercase font-semibold">{order.payment_mode}</span>
        </div>
      </div>

      <div className="text-center text-xs text-gray-400 mt-3 pt-3 border-t border-dashed border-gray-300">
        <p>Thank you for dining with us!</p>
        <p>Please visit again ❤️</p>
      </div>
    </div>
  );
});

export default Receipt;
