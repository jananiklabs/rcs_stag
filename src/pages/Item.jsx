import React, { useState, useEffect, useRef } from 'react';
import { API_BASE_URL } from '../services/api';
import { Trash2 } from 'lucide-react';

const units = ['Kg', 'Litre', 'Nos', 'Packets', 'Box'];

const categoryMap = {
    Grocery: 'food',
    Housekeeping: 'housekeeping',
    'Veg, Meat, Dairy': 'dailie', // 'dailie' covers veg/meat/dairy in backend
};
const labelMap = {
    food: 'Grocery',
    housekeeping: 'Housekeeping',
    dailie: 'Veg, Meat, Dairy',
};

const Items = () => {
    const formRef = useRef(null);
    const [allItems, setAllItems] = useState([]);
    const [categories, setCategories] = useState([]);
    const [selectedCategory, setSelectedCategory] = useState('');
    const [items, setItems] = useState([]);
    const [newItem, setNewItem] = useState(null);
    const [editedItem, setEditedItem] = useState(null);
    const [editIndex, setEditIndex] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [discountExpiryDate, setDiscountExpiryDate] = useState('');

    const categoryIcons = {
        Grocery: '🍽️',
        Housekeeping: '🧹',
        'Veg, Meat, Dairy': '🥦', // Combined icon
    };
    const [userRole, setUserRole] = useState('');
    const [inlineEdit, setInlineEdit] = useState({ index: null, field: '', value: '' });
    const [activeEditField, setActiveEditField] = useState(null); // 'rate' or 'discount'
    const [pendingEdits, setPendingEdits] = useState({});




    const isAdmin = userRole === 'rcs-admin';

    const formFields = isAdmin
        ? ['category', 'item', 'unit', 'gst']
        : ['item', 'unit', 'rate', 'discount', 'expiryDate'];

    const tableFields = isAdmin
        ? ['item', 'unit', 'gst']
        : ['item', 'unit', 'rate', 'package', 'discount']; // ✅ Added 'package'




    useEffect(() => {
        const fetchItems = async () => {
            try {
                const token = localStorage.getItem('authToken');
                const response = await fetch(`${API_BASE_URL}/item/all/list`, {
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json',
                    }
                });

                const result = await response.json();
                if (!result.error && Array.isArray(result.data)) {
                    const frontendCategoryMap = {
                        Grocery: 'food', // ✅ changed from Ration
                        Housekeeping: 'housekeeping',
                        'Veg, Meat, Dairy': 'dailie',
                    };
                    // Filter only those items that match the known backend categories
                    const allowedCategories = ['food', 'housekeeping', 'dailie'];
                    const filteredData = result.data.filter(item =>
                        allowedCategories.includes(item.category?.toLowerCase())
                    );


                    setAllItems(filteredData);
                    setCategories(Object.keys(frontendCategoryMap));
                    setSelectedCategory('Grocery');
                    setUserRole(result.user?.role?.toLowerCase()?.trim());  // 👈 This sets the role from API
                }

            } catch (error) {
                console.error('Error fetching items:', error);
            }
        };

        fetchItems();
    }, []);

    const handleUpdateItem = async () => {
        if (!editedItem?.item?.trim()) return;

        try {
            const token = localStorage.getItem('authToken');

            const payload = {
                category: editedItem.category,
                name: editedItem.item,
                resident: "Grams", // static for now
                indent: editedItem.unit,
                gst: parseInt(editedItem.gst || 0),
            };

            // You should pass the item ID from the selected item
            const itemId = editedItem.id;

            const response = await fetch(`${API_BASE_URL}/item/${itemId}`, {
                method: 'PUT',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload),
            });

            const result = await response.json();

            if (!result.error) {
                // alert('Item updated successfully!');
                setSuccessMessage('Item added successfully!');
                setNewItem(null);
                setEditedItem(null);
                setEditIndex(null);

                // Refresh item list
                const refreshed = await fetch(`${API_BASE_URL}/item/all/list`, {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'application/json',
                    },
                });
                const refreshedResult = await refreshed.json();
                if (!refreshedResult.error && Array.isArray(refreshedResult.data)) {
                    setAllItems(refreshedResult.data);
                }
            } else {
                alert('Failed to update item: ' + (result.message || 'Unknown error'));
            }
        } catch (error) {
            console.error('Error updating item:', error);
            alert('Server error while updating item');
        }
    };
    const normalizeCategory = (cat) => {
        const lower = cat?.toLowerCase();
        const found = Object.entries(categoryMap).find(([, value]) => value === lower);
        if (found) return lower;

        // Fallback if label is accidentally saved like 'Vegetables'
        return categoryMap[cat] || lower;
    };



    const handleCategoryClick = (category) => {
        setSelectedCategory(category);
        setNewItem(null);
    };

    const handleAddRow = () => {
        const backendCategory = categoryMap[selectedCategory]; // Get backend value

        setNewItem({
            item: '',
            category: backendCategory || '', // Prefill correctly
            unit: '',
            gst: '',
            discount: '',
            rate: ''
        });
    };

    const handleSaveRow = async () => {
        if (!newItem?.item?.trim()) return;

        try {
            const token = localStorage.getItem('authToken');

            const payload = {
                category: newItem.category,

                name: newItem.item,
                resident: "Grams", // Placeholder for now, you can make this a dropdown later
                indent: newItem.unit,
                gst: parseInt(newItem.gst || 0),
            };

            const response = await fetch(`${API_BASE_URL}/item`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload),
            });

            const result = await response.json();

            if (!result.error) {
                setSuccessMessage('Item added successfully!');
                setNewItem(null);

                // Re-fetch item list to reflect new data
                const refreshed = await fetch(`${API_BASE_URL}/item/all/list`, {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'application/json',
                    }
                });
                const refreshedResult = await refreshed.json();
                if (!refreshedResult.error && Array.isArray(refreshedResult.data)) {
                    setAllItems(refreshedResult.data);
                }

            } else {
                alert('Failed to add item: ' + (result.message || 'Unknown error'));
            }
        } catch (error) {
            console.error('Error adding item:', error);
            alert('Server error while adding item');
        }
    };


    const filteredItems = items.filter((row) =>
        row.item.toLowerCase().includes(searchQuery.toLowerCase())
    );


    // Updated function to handle combined category filtering
  const getDisplayedCategoryItems = () => {
    let filtered = [];

    // normalize function (removes spaces + hyphens + lowercase)
    const normalize = (str) => str.replace(/[\s-]/g, "").toLowerCase();

    if (selectedCategory === 'Veg, Meat, Dairy') {
        filtered = allItems.filter(item =>
            item.category?.toLowerCase() === 'dailie' &&
            normalize(item.name).includes(normalize(searchQuery))
        );
    } else {
        const backendCategory = categoryMap[selectedCategory];
        filtered = allItems.filter(item =>
            item.category?.toLowerCase() === backendCategory?.toLowerCase() &&
            normalize(item.name).includes(normalize(searchQuery))
        );
    }

    // Sort alphabetically by name
    return filtered.sort((a, b) => a.name.localeCompare(b.name));
};


    const displayedCategoryItems = getDisplayedCategoryItems();

    useEffect(() => {
        if (successMessage) {
            const timer = setTimeout(() => setSuccessMessage(''), 3000);
            return () => clearTimeout(timer);
        }
    }, [successMessage]);

    const saveDiscount = async (itemId, discountValue, expiryDate) => {
        try {
            const token = localStorage.getItem('authToken');

            const payload = {
                id: itemId,
                discount: discountValue,
                expiryDate: expiryDate
            };

            const response = await fetch(`${API_BASE_URL}/item/discount`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload),
            });

            const result = await response.json();

            if (!result.error) {
                console.log('Discount saved successfully:', result.message);
                // optionally refresh your items list here
            } else {
                console.error('Error saving discount:', result.message);
            }
        } catch (error) {
            console.error('Server error while saving discount:', error);
        }
    };

    const handleDeleteItem = async () => {
        if (!editedItem?.id) return;

        const confirmDelete = window.confirm('Are you sure you want to delete this item?');
        if (!confirmDelete) return;

        try {
            const token = localStorage.getItem('authToken');

            const payload = {
                status: 'delete' // ✅ only send status
            };

            const response = await fetch(`${API_BASE_URL}/item/${editedItem.id}`, {
                method: 'PUT',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload),
            });

            const result = await response.json();

            if (!result.error) {
                setSuccessMessage('Item deleted successfully!');
                setEditedItem(null);
                setEditIndex(null);

                // Refresh list
                const refreshed = await fetch(`${API_BASE_URL}/item/all/list`, {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'application/json',
                    },
                });
                const refreshedResult = await refreshed.json();
                if (!refreshedResult.error && Array.isArray(refreshedResult.data)) {
                    setAllItems(refreshedResult.data);
                }
            } else {
                alert('Failed to delete item: ' + (result.message || 'Unknown error'));
            }
        } catch (error) {
            console.error('Error deleting item:', error);
            alert('Server error while deleting item');
        }
    };



    const handleRateSave = async () => {
  const token = localStorage.getItem('authToken');
  const payload = {};

  Object.entries(pendingEdits).forEach(([id, rate]) => {
    if (rate !== '' && !isNaN(rate)) {
      payload[id] = { rate: parseFloat(rate) };
    }
  });

  try {
    const response = await fetch(`${API_BASE_URL}/item/store/data`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json();
    if (!result.error) {
      setSuccessMessage('Rates updated successfully!');
      setActiveEditField(null);
      setPendingEdits({});
      window.scrollTo({ top: 0, behavior: 'smooth' });

      const refreshed = await fetch(`${API_BASE_URL}/item/all/list`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      const refreshedResult = await refreshed.json();
      if (!refreshedResult.error && Array.isArray(refreshedResult.data)) {
        setAllItems(refreshedResult.data);
      }
    } else {
      alert('Failed to update rates: ' + (result.message || 'Unknown error'));
    }
  } catch (error) {
    console.error('Error saving rate:', error);
    alert('Server error while saving rate');
  }
};

const handleDiscountSave = async () => {
  const token = localStorage.getItem('authToken');
  const payload = {};

  Object.keys(pendingEdits).forEach((key) => {
    if (key.endsWith('_expiry')) return;

    const id = key;
    const discount = parseInt(pendingEdits[id] || 0);
    const disc_exp = pendingEdits[`${id}_expiry`] || null;

    if (!isNaN(discount) && disc_exp) {
      payload[id] = { discount, disc_exp };
    }
  });

  try {
    const response = await fetch(`${API_BASE_URL}/item/store/data`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json();
    if (!result.error) {
      setSuccessMessage('Discounts updated successfully!');
      setPendingEdits({});
      setActiveEditField(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });

      const refreshed = await fetch(`${API_BASE_URL}/item/all/list`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      const refreshedResult = await refreshed.json();
      if (!refreshedResult.error && Array.isArray(refreshedResult.data)) {
        setAllItems(refreshedResult.data);
      }
    } else {
      alert('Failed to update discounts: ' + (result.message || 'Unknown error'));
    }
  } catch (error) {
    console.error('Error saving discount:', error);
    alert('Server error while saving discount');
  }
};

const handlePackageSave = async () => {
  const token = localStorage.getItem('authToken');
  const payload = {};

  Object.entries(pendingEdits).forEach(([key, value]) => {
    if (key.endsWith('_qty')) {
      const id = key.replace('_qty', '');
      const qty = parseFloat(value);

      if (!isNaN(qty)) {
        // 🔒 Always fix unit to Kg
        payload[id] = { pack: qty, pack_unit: "Kg" };
      }
    }
  });

  try {
    const response = await fetch(`${API_BASE_URL}/item/store/data`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json();
    if (!result.error) {
      setSuccessMessage('Package saved successfully!');
      setPendingEdits({});
      setActiveEditField(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });

      const refreshed = await fetch(`${API_BASE_URL}/item/all/list`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      const refreshedResult = await refreshed.json();
      if (!refreshedResult.error && Array.isArray(refreshedResult.data)) {
        setAllItems(refreshedResult.data);
      }
    } else {
      alert('Failed to update package: ' + (result.message || 'Unknown error'));
    }
  } catch (error) {
    console.error('Error saving package:', error);
    alert('Server error while saving package');
  }
};

    return (

        <div className="p-8">
            <h2 className="text-xl font-bold text-blue-800 mb-4">Select Category</h2>


            <div className="flex flex-wrap justify-between items-center mb-6 gap-4">
                <div className="flex flex-wrap gap-3">
                    {categories.map((category) => (
                        <button
                            key={category}
                            onClick={() => handleCategoryClick(category)}
                            className={`px-4 py-2 rounded-lg text-sm font-medium border shadow-sm transition flex items-center gap-2 ${selectedCategory === category
                                ? 'bg-blue-600 text-white'
                                : 'bg-white text-blue-700 border-blue-400 hover:bg-blue-100'
                                }`}
                        >
                            <span>{categoryIcons[category]}</span>
                            <span>{category}</span>
                        </button>
                    ))}
                </div>


                <div className="relative">
                    <input
                        type="text"
                        placeholder="Search items..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="border border-gray-300 rounded-lg px-4 py-2 text-sm w-64 focus:ring-1 focus:ring-blue-400 focus:outline-none"
                    />
                </div>
            </div>

            <div className="flex justify-between items-center mb-4">
                <div className="flex justify-between items-center w-full">
                    <h3 className="text-lg font-semibold text-gray-800">{labelMap[selectedCategory.toLowerCase()] || selectedCategory} Items</h3>

                    {userRole === 'rcs-store' && (
                        <>
                        <div className="flex gap-2">
                            <button
                                onClick={() => {
                                    setActiveEditField((prev) => (prev === 'rate' ? null : 'rate'));
                                    setPendingEdits({});
                                }}
                                className="bg-purple-500 text-white px-3 py-1 rounded text-sm hover:bg-purple-600"
                            >
                                Rate
                            </button>

                            <button
                                onClick={() => {
                                    setActiveEditField((prev) => (prev === 'discount' ? null : 'discount'));
                                    setPendingEdits({});
                                }}
                                className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700"
                            >
                                Discount
                            </button>

                            <button
                                onClick={() => {
                                    setActiveEditField((prev) => (prev === 'package' ? null : 'package'));
                                    setPendingEdits({});
                                }}
                                className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700"
                            >
                                Package
                            </button>

                        </div>
                        {activeEditField && (
  <div className="ml-4 flex items-center gap-2">
    {activeEditField === 'rate' && (
      <button
        onClick={handleRateSave}
        className="bg-purple-600 text-white px-4 py-2 rounded text-sm hover:bg-purple-700"
      >
        Save Rate
      </button>
    )}
    {activeEditField === 'discount' && (
      <button
        onClick={handleDiscountSave}
        className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700"
      >
        Save Discount
      </button>
    )}
    {activeEditField === 'package' && (
      <button
        onClick={handlePackageSave}
        className="bg-green-600 text-white px-4 py-2 rounded text-sm hover:bg-green-700"
      >
        Save Package
      </button>
    )}
  </div>
)}
</>
                    )}
                </div>

                {isAdmin && !newItem && (
                    <button
                        onClick={handleAddRow}
                        className="inline-flex items-center whitespace-nowrap gap-1 bg-blue-600 hover:bg-blue-700 text-white font-medium px-3 py-2 text-sm rounded-md shadow-sm transition duration-200"
                    >
                        <span className="text-base">＋</span>
                        <span>Item</span>
                    </button>
                )}

            </div>
            {successMessage && (
                <div className="mb-3 px-4 py-2 bg-green-200 text-green-900 border border-green-400 rounded text-sm font-semibold shadow-sm">
                    ✅ {successMessage}
                </div>

            )}

            <div className={`flex gap-6 ${newItem ? 'items-start' : ''}`}>
                <div className={`${newItem ? 'w-2/3' : 'w-full'}`}>
                    <table className="w-full table-auto border border-gray-300 text-sm mb-8">
                        <thead>
                            <tr className="bg-gray-100 text-left">
                                {tableFields.map((field) => (
                                    <th key={field} className="border px-4 py-2 capitalize">
                                        {field === 'expiryDate'
                                            ? 'Discount Expiry'
                                            : field === 'gst'
                                                ? 'GST'
                                                : field.charAt(0).toUpperCase() + field.slice(1)}
                                    </th>
                                ))}
                                {/* Conditionally show new column */}
                                {userRole === 'rcs-store' && activeEditField && (
                                    <th className="border px-4 py-2 text-left capitalize">
                                        {activeEditField === 'rate'
                                            ? 'Enter Rate'
                                            : activeEditField === 'discount'
                                                ? 'Enter Discount'
                                                : activeEditField === 'package'
                                                    ? 'Enter Package'
                                                    : ''}
                                    </th>

                                )}

                                {userRole === 'rcs-admin' && (
                                    <th className="border px-4 py-2">Action</th>
                                )}
                            </tr>
                        </thead>

                        <tbody>
                            {displayedCategoryItems.map((item, index) => (
                                <tr key={index}>
                                    {tableFields.map((field) => (
                                        <td key={field} className="border px-4 py-2">
                                            {field === 'item'
                                                ? item.name
                                                : field === 'unit'
                                                    ? item.indent
                                                    : field === 'package'
                                                        ? `${item.pack && item.pack !== '0' ? item.pack : '-'} ${item.pack_unit && item.pack_unit !== '0' ? item.pack_unit : ''}`
                                                        // ✅ show saved package
                                                        : item[field]}
                                        </td>
                                    ))}


                                    {activeEditField && (
                                        <td className="border px-2 py-2">
                                            {/* For rate */}
                                            {activeEditField === 'rate' && (
                                                <input
                                                    type="number"
                                                    className="border rounded px-2 py-1 w-24"
                                                    value={pendingEdits[item.id] ?? item.rate ?? ''}

                                                    onChange={(e) =>
                                                        setPendingEdits({ ...pendingEdits, [item.id]: e.target.value })
                                                    }
                                                    placeholder="Enter Rate"
                                                />
                                            )}

                                            {/* For discount */}
                                            {activeEditField === 'discount' && (
                                                <div className="flex gap-2 items-center">
                                                    <input
                                                        type="number"
                                                        className="border rounded px-2 py-1 w-20"
                                                        value={pendingEdits[item.id] ?? item.discount ?? ''}

                                                        onChange={(e) =>
                                                            setPendingEdits({ ...pendingEdits, [item.id]: e.target.value })
                                                        }
                                                        placeholder="Discount %"
                                                    />

                                                    <input
                                                        type="date"
                                                        className="ml-2 border rounded px-1 py-0.5"
                                                        value={
                                                            pendingEdits[`${item.id}_expiry`] !== undefined
                                                                ? pendingEdits[`${item.id}_expiry`]
                                                                : item.disc_exp !== '0'
                                                                    ? item.disc_exp
                                                                    : ''
                                                        }
                                                        min={new Date().toISOString().split('T')[0]} // 🔒 restrict to today or future
                                                        onChange={(e) =>
                                                            setPendingEdits({
                                                                ...pendingEdits,
                                                                [`${item.id}_expiry`]: e.target.value,
                                                            })
                                                        }
                                                    />

                                                </div>
                                            )}

                                         {activeEditField === 'package' && (
  <div className="flex gap-2 items-center">
    <input
      type="number"
      className="border rounded px-2 py-1 w-20"
      value={
        pendingEdits[`${item.id}_qty`] !== undefined
          ? pendingEdits[`${item.id}_qty`]
          : item.pack && item.pack !== '0'
          ? item.pack
          : ''
      }
      onChange={(e) =>
        setPendingEdits({
          ...pendingEdits,
          [`${item.id}_qty`]: e.target.value,
          [`${item.id}_unit`]: 'Kg', // ✅ always force "Kg"
        })
      }
      placeholder="Qty"
    />
    <span className="text-gray-700 font-medium">Kg</span>
  </div>
)}


                                        </td>
                                    )}


                                    {userRole !== 'rcs-store' && (
                                        <td className="border px-2 py-1">
                                            <button
                                                onClick={() => {
                                                    setEditIndex(index);
                                                    setEditedItem({
                                                        id: item.id,
                                                        item: item.name,
                                                        unit: item.indent,
                                                        gst: item.gst,
                                                        discount: item.discount,
                                                        rate: item.rate,
                                                        expiryDate: item.expiryDate,
                                                        category: normalizeCategory(item.category),
                                                    });
                                                    setNewItem(null);
                                                    // 👇 Scroll to form
                                                    setTimeout(() => {
                                                        formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                                    }, 0);
                                                }}
                                                className="bg-blue-500 text-white px-2 py-1 rounded text-sm hover:bg-blue-600"
                                            >
                                                Edit
                                            </button>
                                        </td>
                                    )}

                                </tr>
                            ))}

                        </tbody>
                        {activeEditField && (
                            <tfoot>
                                <tr>
                                    <td colSpan={tableFields.length + 1} className="border px-4 py-3 text-right space-x-2">
                                        {activeEditField === 'rate' && (
                                            <button
                                                onClick={async () => {
                                                    const token = localStorage.getItem('authToken');
                                                    const payload = {};

                                                    Object.entries(pendingEdits).forEach(([id, rate]) => {
                                                        if (rate !== '' && !isNaN(rate)) {
                                                            payload[id] = { rate: parseFloat(rate) };
                                                        }
                                                    });

                                                    try {
                                                        const response = await fetch('https://rcs-dms.onlinetn.com/api/v1//item/store/data', {
                                                            method: 'PUT',
                                                            headers: {
                                                                Authorization: `Bearer ${token}`,
                                                                'Content-Type': 'application/json',
                                                            },
                                                            body: JSON.stringify(payload),
                                                        });

                                                        const result = await response.json();
                                                        if (!result.error) {
                                                            setSuccessMessage('Rates updated successfully!');
                                                            setActiveEditField(null);
                                                            setPendingEdits({});
                                                            window.scrollTo({ top: 0, behavior: 'smooth' });

                                                            const refreshed = await fetch(`${API_BASE_URL}/item/all/list`, {
                                                                headers: {
                                                                    Authorization: `Bearer ${token}`,
                                                                    'Content-Type': 'application/json',
                                                                }
                                                            });
                                                            const refreshedResult = await refreshed.json();
                                                            if (!refreshedResult.error && Array.isArray(refreshedResult.data)) {
                                                                setAllItems(refreshedResult.data);
                                                            }
                                                        } else {
                                                            alert('Failed to update rates: ' + (result.message || 'Unknown error'));
                                                        }
                                                    } catch (error) {
                                                        console.error('Error saving rate:', error);
                                                        alert('Server error while saving rate');
                                                    }
                                                }}
                                                className="bg-purple-600 text-white px-4 py-2 rounded text-sm hover:bg-purple-700"
                                            >
                                                Save Rate
                                            </button>
                                        )}

                                        {activeEditField === 'discount' && (
                                            <button
                                                onClick={async () => {
                                                    const token = localStorage.getItem('authToken');
                                                    const payload = {};

                                                    Object.keys(pendingEdits).forEach(key => {
                                                        if (key.endsWith('_expiry')) return;

                                                        const id = key;
                                                        const discount = parseInt(pendingEdits[id] || 0);
                                                        const disc_exp = pendingEdits[`${id}_expiry`] || null;

                                                        if (!isNaN(discount) && disc_exp) {
                                                            payload[id] = { discount, disc_exp };
                                                        }
                                                    });

                                                    try {
                                                        const response = await fetch('https://rcs-dms.onlinetn.com/api/v1//item/store/data', {
                                                            method: 'PUT',
                                                            headers: {
                                                                Authorization: `Bearer ${token}`,
                                                                'Content-Type': 'application/json',
                                                            },
                                                            body: JSON.stringify(payload),
                                                        });

                                                        const result = await response.json();
                                                        if (!result.error) {
                                                            setSuccessMessage('Discounts updated successfully!');
                                                            setPendingEdits({});
                                                            setActiveEditField(null);
                                                            window.scrollTo({ top: 0, behavior: 'smooth' });

                                                            const refreshed = await fetch(`${API_BASE_URL}/item/all/list`, {
                                                                headers: {
                                                                    Authorization: `Bearer ${token}`,
                                                                    'Content-Type': 'application/json',
                                                                }
                                                            });
                                                            const refreshedResult = await refreshed.json();
                                                            if (!refreshedResult.error && Array.isArray(refreshedResult.data)) {
                                                                setAllItems(refreshedResult.data);
                                                            }
                                                        } else {
                                                            alert('Failed to update discounts: ' + (result.message || 'Unknown error'));
                                                        }
                                                    } catch (error) {
                                                        console.error('Error saving discount:', error);
                                                        alert('Server error while saving discount');
                                                    }
                                                }}
                                                className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700"
                                            >
                                                Save Discount
                                            </button>
                                        )}

                                        {activeEditField === 'package' && (
                                            <button
                                                onClick={async () => {
                                                    const token = localStorage.getItem('authToken');
                                                    console.log("Pending Edits for Package:", pendingEdits);

                                                    const payload = {};

                                                    Object.entries(pendingEdits).forEach(([key, value]) => {
                                                        if (key.endsWith('_qty')) {
                                                            const id = key.replace('_qty', '');
                                                            const qty = parseFloat(value);

                                                            // Try to get the unit from pendingEdits or fallback to original item
                                                            const unit =
                                                                pendingEdits[`${id}_unit`] ||
                                                                displayedCategoryItems.find(item => item.id.toString() === id)?.pack_unit ||
                                                                '';

                                                            if (!isNaN(qty) && unit) {
                                                                payload[id] = { pack: qty, pack_unit: unit }; // ✅ pack not packs
                                                            }
                                                        }
                                                    });


                                                    try {
                                                        const response = await fetch('https://rcs-dms.onlinetn.com/api/v1//item/store/data', {
                                                            method: 'PUT',
                                                            headers: {
                                                                Authorization: `Bearer ${token}`,
                                                                'Content-Type': 'application/json',
                                                            },
                                                            body: JSON.stringify(payload),
                                                        });

                                                        const result = await response.json();
                                                        if (!result.error) {
                                                            setSuccessMessage('Package saved successfully!');
                                                            setPendingEdits({});
                                                            setActiveEditField(null);
                                                            window.scrollTo({ top: 0, behavior: 'smooth' });

                                                            const refreshed = await fetch(`${API_BASE_URL}/item/all/list`, {
                                                                headers: {
                                                                    Authorization: `Bearer ${token}`,
                                                                    'Content-Type': 'application/json',
                                                                }
                                                            });
                                                            const refreshedResult = await refreshed.json();
                                                            if (!refreshedResult.error && Array.isArray(refreshedResult.data)) {
                                                                setAllItems(refreshedResult.data);
                                                            }
                                                        } else {
                                                            alert('Failed to update package: ' + (result.message || 'Unknown error'));
                                                        }
                                                    } catch (error) {
                                                        console.error('Error saving package:', error);
                                                        alert('Server error while saving package');
                                                    }
                                                }}
                                                className="bg-green-600 text-white px-4 py-2 rounded text-sm hover:bg-green-700"
                                            >
                                                Save Package
                                            </button>
                                        )}


                                    </td>
                                </tr>
                            </tfoot>

                        )}

                    </table>
                </div>

                {/* Add/Edit Form */}
                {(newItem || editedItem) && (
                    <div
                        ref={formRef}
                        className="w-1/3 bg-white p-4 border border-gray-300 rounded-xl shadow relative max-h-[450px] overflow-y-auto">
                        <button
                            onClick={() => {
                                setNewItem(null);
                                setEditedItem(null);
                                setEditIndex(null);
                            }}
                            className="absolute top-2 right-2 text-gray-500 hover:text-red-500 text-lg font-bold"
                            title="Close"
                        >
                            ✖
                        </button>

                        <h4 className="text-md font-bold text-gray-700 mb-4">
                            {editedItem ? 'Edit Item' : 'Add New Item'}
                        </h4>

                        <div className="space-y-4 text-sm">
                            {formFields.includes('category') && (
                                <div>
                                    <label className="block font-medium text-gray-600 mb-1">Category</label>
                                    <select
                                        value={editedItem ? editedItem.category : newItem.category}
                                        onChange={(e) =>
                                            editedItem
                                                ? setEditedItem({ ...editedItem, category: e.target.value })
                                                : setNewItem({ ...newItem, category: e.target.value })
                                        }
                                        className="w-full border px-3 py-2 rounded"
                                    >
                                        <option value="food">Grocery</option>
                                        <option value="dailie">Veg / Meat / Dairy</option>
                                        <option value="housekeeping">Housekeeping</option>
                                    </select>

                                </div>
                            )}

                            {formFields.includes('item') && (
                                <div>
                                    <label className="block font-medium text-gray-600 mb-1">Item</label>
                                    <input
                                        type="text"
                                        value={editedItem ? editedItem.item : newItem.item}
                                        onChange={(e) =>
                                            editedItem
                                                ? setEditedItem({ ...editedItem, item: e.target.value })
                                                : setNewItem({ ...newItem, item: e.target.value })
                                        }
                                        className="w-full border px-3 py-2 rounded"
                                    />
                                </div>
                            )}

                            {formFields.includes('unit') && (
                                <div>
                                    <label className="block font-medium text-gray-600 mb-1">Unit</label>
                                    <select
                                        value={editedItem ? editedItem.unit : newItem.unit}
                                        onChange={(e) =>
                                            editedItem
                                                ? setEditedItem({ ...editedItem, unit: e.target.value })
                                                : setNewItem({ ...newItem, unit: e.target.value })
                                        }
                                        className="w-full border px-3 py-2 rounded"
                                    >
                                        <option value="">Select Unit</option>
                                        {units.map((unit, i) => (
                                            <option key={i} value={unit}>{unit}</option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            {formFields.includes('rate') && (
                                <div>
                                    <label className="block font-medium text-gray-600 mb-1 ">Rate (Per Kg)</label>
                                    <input
                                        type="number"
                                        value={editedItem ? editedItem.rate : newItem.rate}
                                        onChange={(e) =>
                                            editedItem
                                                ? setEditedItem({ ...editedItem, rate: e.target.value })
                                                : setNewItem({ ...newItem, rate: e.target.value })
                                        }
                                        className="w-full border px-3 py-2 rounded"
                                        placeholder="Enter Rate"
                                    />
                                </div>
                            )}

                            {formFields.includes('gst') && (
                                <div>
                                    <label className="block font-medium text-gray-600 mb-1">GST (%)</label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={editedItem ? editedItem.gst : newItem.gst}
                                        onChange={(e) =>
                                            editedItem
                                                ? setEditedItem({ ...editedItem, gst: e.target.value })
                                                : setNewItem({ ...newItem, gst: e.target.value })
                                        }
                                        className="w-full border px-3 py-2 rounded"
                                        placeholder="Enter GST %"
                                    />
                                </div>
                            )}

                            {formFields.includes('discount') && (
                                <div>
                                    <label className="block font-medium text-gray-600 mb-1">Discount (%)</label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={editedItem ? editedItem.discount : newItem.discount}
                                        onChange={(e) =>
                                            editedItem
                                                ? setEditedItem({ ...editedItem, discount: e.target.value })
                                                : setNewItem({ ...newItem, discount: e.target.value })
                                        }
                                        className="w-full border px-3 py-2 rounded"
                                        placeholder="Enter Discount %"
                                    />
                                </div>
                            )}

                            {formFields.includes('expiryDate') && (
                                <div>
                                    <label className="block font-medium text-gray-600 mb-1">Discount Expiry Date</label>
                                    <input
                                        type="date"
                                        value={editedItem ? editedItem.expiryDate || '' : newItem.expiryDate || ''}
                                        onChange={(e) =>
                                            editedItem
                                                ? setEditedItem({ ...editedItem, expiryDate: e.target.value })
                                                : setNewItem({ ...newItem, expiryDate: e.target.value })
                                        }
                                        className="w-full border px-3 py-2 rounded"
                                    />
                                </div>
                            )}


                            <div className="flex justify-between items-center gap-4 mt-4">
                                <button
                                    onClick={() => {
                                        if (editedItem) {
                                            handleUpdateItem();
                                        } else {
                                            handleSaveRow();
                                        }
                                    }}
                                    className="flex-1 bg-blue-600 text-white py-2 rounded hover:bg-blue-700"
                                >
                                    {editedItem ? 'Save Changes' : 'Add Item'}
                                </button>

                                {editedItem && (
                                    <button
                                        onClick={handleDeleteItem}
                                        className="text-red-600 hover:text-red-800 p-2 rounded"
                                        title="Delete Item"
                                    >
                                        <Trash2 size={20} />
                                    </button>

                                )}
                            </div>

                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Items;

