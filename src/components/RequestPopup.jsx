import { useState } from "react";
import { X, AlertCircle } from "lucide-react";

export default function RequestPopup({
  open,
  onClose,
  onConfirm,
  items = [],
  loading = false,
  userRole = "rcs-store", // "rcs-store" | "supply" | "ind-apr"
}) {
  const [remarks, setRemarks] = useState("");

  if (!open) return null;

  const handleSubmit = () => {
    if (remarks.trim()) {
      onConfirm(remarks);
      setRemarks("");
    }
  };

  const handleCancel = () => {
    setRemarks("");
    onClose();
  };

  // 🔹 Role-based behavior
  const isStore = userRole === "rcs-store";
  const isIndentApprover = userRole === "ind-apr";
  const showNote = !isStore && !isIndentApprover; // show note only for supply

  let requestLabel = "Request GRN";
  if (isStore) requestLabel = "Request Dispatch";
  if (isIndentApprover) requestLabel = "Request Order";

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-3xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-xl font-semibold text-gray-800">{requestLabel}</h2>
          <button
            onClick={handleCancel}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 overflow-y-auto flex-1">
          {/* ⚠️ Note (for supply role only) */}
          {showNote && (
            <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg flex items-start gap-2">
              <AlertCircle
                className="text-yellow-600 flex-shrink-0 mt-0.5"
                size={20}
              />
              <p className="text-sm text-yellow-800">
                <strong>Note:</strong> These item stocks will be changed upon
                confirmation.
              </p>
            </div>
          )}

          {/* Items Table */}
          {loading ? (
            <div className="text-center py-8 text-gray-500">
              Loading items...
            </div>
          ) : items.length > 0 ? (
            <div className="mb-4">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">
                Order Items
              </h3>
              <div className="border border-gray-200 rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium text-gray-700">
                        S.No
                      </th>
                      <th className="px-3 py-2 text-left font-medium text-gray-700">
                        Item Name
                      </th>

                      {/* 🔹 Dynamic Column */}
                      {isStore ? (
                        <th className="px-3 py-2 text-right font-medium text-gray-700">
                          Dispatched
                        </th>
                      ) : isIndentApprover ? (
                        <th className="px-3 py-2 text-right font-medium text-gray-700">
                          Ordered
                        </th>
                      ) : (
                        <th className="px-3 py-2 text-right font-medium text-gray-700">
                          Received
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {items.map((item, index) => (
                      <tr key={item.id || index} className="hover:bg-gray-50">
                        <td className="px-3 py-2 text-gray-600">{index + 1}</td>
                        <td className="px-3 py-2">
                          <div className="flex flex-col">
                            <span className="text-gray-800">{item.name}</span>
                            {item.unit && (
                              <span className="text-xs text-gray-500">
                                Unit: {item.unit}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* 🔹 Conditional Column Value */}
                        {isStore ? (
                          <td className="px-3 py-2 text-right text-gray-700">
                            {parseFloat(item.disp_qty || 0).toFixed(3)}{" "}
                            {item.unit}
                          </td>
                        ) : isIndentApprover ? (
                          <td className="px-3 py-2 text-right text-gray-700">
                            {parseFloat(item.qty || 0).toFixed(3)} {item.unit}
                          </td>
                        ) : (
                          <td className="px-3 py-2 text-right text-gray-700">
                            {item.grn_qty ? (
                              <span className="text-green-700 font-medium">
                                {parseFloat(item.grn_qty).toFixed(3)} {item.unit}
                              </span>
                            ) : (
                              <span className="text-gray-400 text-xs">
                                Not Received
                              </span>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}

          {/* Remarks Section */}
          <div>
            <label
              htmlFor="remarks"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Remarks <span className="text-red-500">*</span>
            </label>
            <textarea
              id="remarks"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Enter your remarks here..."
              className="w-full h-32 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-3 p-4 border-t border-gray-200">
          <button
            onClick={handleCancel}
            className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors font-medium"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!remarks.trim()}
            className="flex-1 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors font-medium disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            {requestLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
