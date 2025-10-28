import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { API_BASE_URL } from '../services/api';

const DispatchOrder = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [orderDetails, setOrderDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [dispatchData, setDispatchData] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
const [showPopup, setShowPopup] = useState(false);
const [vehicleNumber, setVehicleNumber] = useState('');
const [driverName, setDriverName] = useState('');
const [driverPhone, setDriverPhone] = useState('');
const [vehicleType, setVehicleType] = useState('');
const [eWayBill, setEWayBill] = useState(false);


  // Fetch order details
  useEffect(() => {
    const fetchOrderDetails = async () => {
      setLoading(true);

      try {
        const token = localStorage.getItem('authToken');
        const response = await fetch(`${API_BASE_URL}/indent/${id}/store-data`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        const result = await response.json();

        if (response.ok && !result.error) {
          const details = result.data || result;
          setOrderDetails(details);

          // Initialize dispatch data with order quantities
          if (details && details.length > 0) {
const initialDispatchData = details.map(item => ({
  id: item.id,
  name: item.name,
  orderQuantity: item.qty,
  unit: item.unit,
  rate: item.rate,
  pack: item.pack,
  no_of_packs: item.no_of_packs,
  // If item has no pack -> always default to ordered qty (ignore saved dispatch)
  dispatchQuantity: item.pack === 0
    ? item.qty
    : (parseFloat(item.dispatch) > 0 ? item.dispatch : 0),
  remarks: ''
}));

            setDispatchData(initialDispatchData);
          }
        }
      } catch (err) {
        console.error('Error fetching order details:', err);
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchOrderDetails();
    }
  }, [id]);

  // Handle dispatch quantity change
const handleDispatchQuantityChange = (itemId, rawValue) => {
  setDispatchData(prev =>
    prev.map(item => {
      if (item.id !== itemId) return item;

      const pack = Number(item.pack);
      const orderQty = Number(item.orderQuantity);
      const isBlank = rawValue === '';
      const inputQty = parseFloat(rawValue);

      // allow empty typing state
      if (isBlank || isNaN(inputQty)) {
        return { ...item, dispatchQuantity: '', no_of_packs: '-' };
      }

      // block negatives
      if (inputQty < 0) {
        return { ...item, dispatchQuantity: 0, no_of_packs: pack > 0 ? 0 : '-' };
      }

      // === PACK = 0: do NOT round / cap / calculate — accept what's entered ===
      if (pack === 0) {
        return {
          ...item,
          dispatchQuantity: inputQty, // keep exact value user entered
          no_of_packs: '-',
        };
      }

      // === pack > 0: keep pack-based rounding / cap logic (unchanged) ===
      let roundedQty;
      const lower = Math.floor(inputQty / pack) * pack;
      const higher = Math.ceil(inputQty / pack) * pack;
      roundedQty = (Math.abs(higher - inputQty) < Math.abs(inputQty - lower)) ? higher : lower;

      if (roundedQty > orderQty) {
        roundedQty = Math.floor(orderQty / pack) * pack;
      }

      return {
        ...item,
        dispatchQuantity: roundedQty,
        no_of_packs: Math.floor((roundedQty || 0) / pack),
      };
    })
  );
};

  // Handle remarks change
  const handleRemarksChange = (itemId, value) => {
    setDispatchData(prev =>
      prev.map(item =>
        item.id === itemId
          ? { ...item, remarks: value }
          : item
      )
    );
  };

  // Handle form submission
const handleSubmitDispatch = async () => {
  // Validate dispatch quantities
  let hasError = false;

  for (const item of dispatchData) {
    const qtyStr = item.dispatchQuantity;
    const qty = parseFloat(qtyStr);
if (
  qtyStr === "" ||  // only empty is invalid
  isNaN(qty) ||     // invalid number
  qty < 0           // still block negatives
) {
  alert(`Invalid dispatch quantity for item "${item.name}".`);
  hasError = true;
  break;
}


    // Round quantity to 3 decimal places for consistency
    item.dispatchQuantity = qty.toFixed(3);
  }

  if (hasError) {
    return;
  }

  // ✅ Validate phone number
  if (!/^\d{10}$/.test(driverPhone)) {
    alert("Please enter a valid 10-digit phone number.");
    return;
  }

  setSubmitting(true);

  try {
    const token = localStorage.getItem('authToken');
    const response = await fetch(`${API_BASE_URL}/indent/${id}/dispatch`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        dispatch: new Date().toISOString().slice(0, 10),
        vehicleNumber,
        vehicleType,
        driverName,
        driverPhone,
        bill: eWayBill ? "yes" : "no",
       items: dispatchData.map(item => ({
  id: item.id,
  qty: parseFloat(item.dispatchQuantity).toFixed(3),
  remarks: item.remarks,
packs: item.no_of_packs || ""   // 🔹 send number of packs instead of pack size

}))
      }),
    });

    const result = await response.json();

    if (response.ok && !result.error) {
      setSuccessMessage('Order dispatched successfully!');
      navigate('/indent-request');
    } else {
      alert(result.message || 'Error dispatching order');
    }
  } catch (err) {
    console.error('Error dispatching order:', err);
    alert('Error dispatching order. Please try again.');
  } finally {
    setSubmitting(false);
  }
};


  // Handle back to orders list
  const handleBackToOrders = () => {
    navigate('/indent-request');
  };

  useEffect(() => {
    if (successMessage || errorMessage) {
      const timer = setTimeout(() => {
        setSuccessMessage('');
        setErrorMessage('');
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [successMessage, errorMessage]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto p-6 bg-gray-50 rounded-lg">
        {successMessage && (
          <div className="mb-3 px-4 py-2 bg-green-100 text-green-800 rounded text-sm font-medium">
            {successMessage}
          </div>
        )}
        <div className="bg-white shadow rounded-lg p-6 h-full flex flex-col">
          <div className="text-center py-8">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading order details...</p>
          </div>
        </div>
      </div>
    );
  }
const dispatchSummary = dispatchData.reduce(
  (summary, item) => {
    const qty = parseFloat(item.dispatchQuantity || 0);
    const packs = item.pack > 0 ? Math.floor(qty / item.pack) : 0;

    if (qty > 0) {
      return {
        totalItems: summary.totalItems + 1,
        totalQty: summary.totalQty + qty,
        totalPacks: summary.totalPacks + packs,
      };
    }

    return summary; // skip items with 0 qty
  },
  { totalItems: 0, totalQty: 0, totalPacks: 0 }
);


  return (
    <div className="max-w-7xl mx-auto p-6 bg-gray-50 rounded-lg">
      <div className="bg-white shadow rounded-lg p-6 h-full flex flex-col">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-semibold text-gray-800">Dispatch Order #{id}</h1>
          <button
            onClick={handleBackToOrders}
            className="px-4 py-2 bg-sky-600 text-white rounded hover:bg-sky-700 transition flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to Orders
          </button>
        </div>

        {/* Order Items Dispatch Table */}
        {orderDetails && orderDetails.length > 0 ? (
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200 mb-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Items to Despatch</h3>
            <div className="overflow-x-auto">
              <table className="w-full table-auto border-collapse border border-gray-300">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border border-gray-300 px-4 py-2 text-left">S.No</th>
                    <th className="border border-gray-300 px-4 py-2 text-left">Item Name</th>
                    <th className="border border-gray-300 px-4 py-2 text-center">Rate</th>
                    <th className="border border-gray-300 px-6 py-2 text-center w-32">Ordered</th>
                    <th className="border border-gray-300 px-4 py-2 text-center">Diff</th>
                    <th className="border border-gray-300 px-4 py-2 text-center">Despatch</th>
                    <th className="border border-gray-300 px-2 py-2 text-center w-44">Despatch Detail</th>
                  </tr>
                </thead>
                <tbody>
                  {dispatchData
                    .filter(item => Number(item.orderQuantity || 0) > 0)
                    .map((item, index) => {
                      const dispatchQty = Number(item.dispatchQuantity || 0);
                      const orderQty = Number(item.orderQuantity || 0);
                      const diff = dispatchQty - orderQty;

                      return (
                        <tr key={item.id} className="hover:bg-gray-50">
                          <td className="border border-gray-300 px-4 py-2">{index + 1}.</td>

                        <td className="border border-gray-300 px-4 py-2 font-medium">
  <div className="text-gray-800">{item.name} 
      <span className="ml-2 inline-block bg-blue-100 text-blue-800 text-xs font-semibold px-2 py-0.5 rounded">
      {item.unit}
    </span>
  </div>
  {item.pack > 0 && (
    <div className="mt-1 inline-block bg-yellow-100 text-yellow-800 text-xs font-semibold px-2 py-0.5 rounded">
      Pack: {item.pack} {item.unit}
    </div>
  )}
</td>
                          <td className="border border-gray-300 px-4 py-2 text-right">
                            ₹{Number(item.rate).toFixed(3)}
                          </td>

                          <td className="border border-gray-300 px-6 py-2 text-right">
                            {orderQty.toFixed(3)}
                          </td>

                          <td className="border border-gray-300 px-2 py-2 text-center font-semibold">
                            <span className={diff < 0 ? "text-red-600" : diff > 0 ? "text-green-600" : "text-gray-700"}>
                              {diff.toFixed(2)}
                            </span>
                          </td>

                          <td className="border border-gray-300 px-4 py-2 text-center">
                            <div className="flex items-center justify-center gap-2">
    <input
  type="number"
  min="0"
  max={item.pack > 0 ? orderQty : undefined} // only enforce max for packed items
  step={item.pack > 0 ? item.pack : "any"}   // allow any decimals for pack=0
  value={item.dispatchQuantity ?? ''}
  onChange={(e) => {
    // keep raw typing value (no early validation), final logic runs onBlur
    const raw = e.target.value;
    setDispatchData(prev =>
      prev.map(data =>
        data.id === item.id ? { ...data, dispatchQuantity: raw } : data
      )
    );
  }}
  onBlur={(e) => handleDispatchQuantityChange(item.id, e.target.value)}
  className="w-20 px-2 py-1 border border-gray-300 rounded text-center focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
/>

                              {/* <span className="text-sm text-gray-600">{item.unit}</span> */}
                            </div>
                          </td>

                    <td className="border border-gray-300 px-2 py-2 text-center w-44">
  <div className="flex items-center gap-2">
    {item.pack > 0 && dispatchQty > 0 && (
      <span className="inline-flex items-center bg-green-100 text-green-800 text-xs font-semibold px-2 py-0.5 rounded whitespace-nowrap">
        {Math.floor(dispatchQty / item.pack)} packs
      </span>
    )}
    <input
      type="text"
      value={item.remarks}
      onChange={(e) => handleRemarksChange(item.id, e.target.value)}
      className="flex-1 px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
      placeholder="Enter remarks (optional)"
    />
  </div>
</td>

                        </tr>
                      );
                    })}
                </tbody>
              </table>

            </div>
          </div>
        ) : (
          <div className="bg-white rounded-lg p-4 border border-gray-200 text-center text-gray-500 mb-6">
            <p>No items found for this order</p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex justify-center gap-4">
          <button
            onClick={handleBackToOrders}
            className="px-6 py-3 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition"
          >
            Cancel
          </button>
          <button
            onClick={() => setShowPopup(true)}
            disabled={submitting}
            className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {submitting ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                Despatching...
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                </svg>
                Confirm Despatch
              </>
            )}
          </button>
        </div>
{showPopup && (
  <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4">
    <div className="bg-white rounded-xl shadow-2xl w-full max-w-xl border border-gray-100 overflow-hidden">
      
      {/* Header Section */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold text-white">Dispatch Order Summary</h2>
          </div>
          <button
            onClick={() => setShowPopup(false)}
            className="text-white hover:bg-white hover:bg-opacity-20 rounded-full p-2 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      <div className="px-6 py-4 space-y-4">
        {/* Order Summary Section */}
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-4">
          {/* Header and Date - Properly Aligned */}
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-4 gap-2">
            <h3 className="text-base font-semibold text-blue-800">
              Order Summary for Items to be Dispatched
            </h3>
            <div className="bg-white px-3 py-1 rounded-md text-xs border border-blue-200">
  <span className="font-semibold text-gray-900 ml-1">
    {new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })}
  </span>
</div>

          </div>

          {/* Info Grid - Perfectly Aligned */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-white bg-opacity-70 rounded-md p-3 border border-blue-100">
              <div className="flex justify-between items-center">
                <span className="font-medium text-gray-700 text-sm">Total Items:</span>
                <span className="font-bold text-gray-900">{dispatchSummary.totalItems}</span>
              </div>
            </div>

            <div className="bg-white bg-opacity-70 rounded-md p-3 border border-blue-100">
              <div className="flex justify-between items-center">
                <span className="font-medium text-gray-700 text-sm">Total Quantity:</span>
                <span className="font-bold text-gray-900">{dispatchSummary.totalQty.toFixed(2)}</span>
              </div>
            </div>

            <div className="bg-white bg-opacity-70 rounded-md p-3 border border-blue-100">
              <div className="flex justify-between items-center">
                <span className="font-medium text-gray-700 text-sm">Total Packs:</span>
                <span className="font-bold text-gray-900">{dispatchSummary.totalPacks}</span>
              </div>
            </div>

            <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-md p-3 border border-green-200">
              <div className="flex justify-between items-center">
                <span className="font-medium text-gray-700 text-sm">Est. Value:</span>
                <span className="font-bold text-green-700">
                  ₹{dispatchData.reduce((sum, item) => sum + (item.dispatchQuantity * item.rate || 0), 0).toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Vehicle & Incharge Details */}
        <div className="space-y-3">
          <h4 className="text-base font-semibold text-gray-800">Vehicle & Incharge Details</h4>
          
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Vehicle Number
                </label>
                <input
                  type="text"
                  value={vehicleNumber}
                  onChange={(e) => setVehicleNumber(e.target.value)}
                  className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all bg-white"
                  placeholder="e.g., TN 01 AB 1234"
                />
              </div>
              
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Vehicle Type
                </label>
                <input
                  type="text"
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value)}
                  className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all bg-white"
                  placeholder="e.g., Truck / Van"
                />
              </div>
              
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Incharge Name
                </label>
                <input
                  type="text"
                  value={driverName}
                  onChange={(e) => setDriverName(e.target.value)}
                  className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all bg-white"
                  placeholder="e.g., Ravi Kumar"
                />
              </div>
              
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Incharge Phone
                </label>
                <input
  type="tel"
  value={driverPhone}
  onChange={(e) => {
    // allow only numbers, max 10 digits
    const value = e.target.value.replace(/\D/g, "").slice(0, 10);
    setDriverPhone(value);
  }}
  className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all bg-white"
  placeholder="e.g., 9876543210"
/>

              </div>
            </div>
          </div>
        </div>

        {/* E-Way Bill Section */}
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={eWayBill}
              onChange={(e) => setEWayBill(e.target.checked)}
              className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
            />
            <span className="text-gray-800 font-medium text-sm">E-Way Bill Required</span>
          </label>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="bg-gray-50 px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
        <button
          onClick={() => setShowPopup(false)}
          className="px-5 py-2 text-sm font-semibold bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={handleSubmitDispatch}
          className="px-5 py-2 text-sm font-semibold bg-gradient-to-r from-green-600 to-green-700 text-white rounded-lg hover:from-green-700 hover:to-green-800 transition-all shadow-md"
        >
          Submit Dispatch
        </button>
      </div>
    </div>
  </div>
)}
      </div>
    </div>
  );
};

export default DispatchOrder;

