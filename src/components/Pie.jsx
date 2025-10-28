import React from "react";
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts";

const PieChartComponent = ({ data }) => {
  // Static data if no data is passed
  const staticData = [
    { name: "Received Orders", value: 450 },
    { name: "Dispatched Orders", value: 320 },
    { name: "Completed Orders", value: 280 },
    { name: "PC Pending", value: 150 },
    { name: "Invoice Pending", value: 100 },
    { name: "Payment Pending", value: 80 }
  ];

  const chartData = data && data.length > 0 ? data : staticData;
  
  const COLORS = [
    "#10b981", // green
    "#f59e0b", // amber
    "#3b82f6", // blue
    "#a855f7", // purple
    "#ec4899", // pink
    "#22c55e"  // light green
  ];

  // Calculate total for center display
  const total = chartData.reduce((sum, item) => sum + item.value, 0);

  // Custom label to show percentage
  const renderLabel = (entry) => {
    const percent = ((entry.value / total) * 100).toFixed(1);
    return `${percent}%`;
  };

  return (
    <div style={{ width: "100%", height: 450, position: "relative" }}>
      <ResponsiveContainer>
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="45%"
            innerRadius={90}
            outerRadius={130}
            fill="#8884d8"
            paddingAngle={3}
            dataKey="value"
            label={renderLabel}
            labelLine={false}
            stroke="white"
            strokeWidth={2}
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip 
            formatter={(value, name) => [`${value} orders`, name]}
            contentStyle={{
              backgroundColor: 'rgba(255, 255, 255, 0.98)',
              border: '1px solid #e5e7eb',
              borderRadius: '12px',
              padding: '10px 14px',
              boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
            }}
          />
        </PieChart>
      </ResponsiveContainer>
      
      {/* Center Text */}
      <div 
        style={{
          position: 'absolute',
          top: '38%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          textAlign: 'center'
        }}
      >
        <div style={{ fontSize: '48px', fontWeight: 'bold', color: '#1e293b' }}>
          {total}
        </div>
        <div style={{ fontSize: '14px', color: '#64748b', fontWeight: '500', marginTop: '4px' }}>
          Total Orders
        </div>
      </div>

      {/* Custom Legend */}
      <div style={{ marginTop: '20px', padding: '0 20px' }}>
        {chartData.map((item, index) => {
          const percentage = ((item.value / total) * 100).toFixed(1);
          return (
            <div 
              key={index}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 12px',
                marginBottom: '6px',
                borderRadius: '8px',
                backgroundColor: '#f8fafc',
                transition: 'background-color 0.2s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f1f5f9'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#f8fafc'}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div 
                  style={{
                    width: '16px',
                    height: '16px',
                    borderRadius: '50%',
                    backgroundColor: COLORS[index % COLORS.length],
                    boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                  }}
                ></div>
                <span style={{ fontSize: '14px', color: '#475569', fontWeight: '500' }}>
                  {item.name}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '14px', fontWeight: 'bold', color: '#1e293b' }}>
                  {item.value}
                </span>
                <span 
                  style={{
                    fontSize: '12px',
                    color: '#64748b',
                    backgroundColor: '#e2e8f0',
                    padding: '4px 8px',
                    borderRadius: '12px',
                    fontWeight: '500'
                  }}
                >
                  {percentage}%
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// Example usage:
const App = () => {
  // You can pass your own data or leave it empty to use static data
  const myData = [
    { name: "Category A", value: 400 },
    { name: "Category B", value: 300 },
    { name: "Category C", value: 200 },
    { name: "Category D", value: 150 }
  ];

  return (
    <div style={{ padding: '40px', maxWidth: '600px', margin: '0 auto' }}>
      <h1 style={{ textAlign: 'center', marginBottom: '30px', color: '#1e293b' }}>
        Order Statistics
      </h1>
      {/* Use with static data */}
      <PieChartComponent />
      
      {/* Or pass your own data */}
      {/* <PieChartComponent data={myData} /> */}
    </div>
  );
};

export default PieChartComponent; // Change this line