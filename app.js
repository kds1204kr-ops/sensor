// PWA Service Worker Registration
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js')
      .then(reg => console.log('Service Worker registered.', reg.scope))
      .catch(err => console.log('Service Worker registration failed:', err));
  });
}

// Global Variables
const statusTime = document.getElementById('status-time');
const liveIndicator = document.getElementById('live-indicator');

// Card elements
const valTemp = document.getElementById('val-temp');
const valHumid = document.getElementById('val-humid');
const valCo = document.getElementById('val-co');

const barTemp = document.getElementById('bar-temp');
const barHumid = document.getElementById('bar-humid');
const barCo = document.getElementById('bar-co');

const statusTemp = document.getElementById('status-temp');
const statusHumid = document.getElementById('status-humid');
const statusCo = document.getElementById('status-co');

const logsList = document.getElementById('logs-list');

// Chart Instance
let trendChart = null;

// Update iPhone Status Bar Time (HH:MM)
function updateStatusBarTime() {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  statusTime.textContent = `${hours}:${minutes}`;
}
setInterval(updateStatusBarTime, 1000);
updateStatusBarTime();

// Initialize Chart.js Trend Graph
function initChart() {
  const ctx = document.getElementById('trendChart').getContext('2d');
  
  // Custom design for chart lines
  trendChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: [],
      datasets: [
        {
          label: '온도',
          borderColor: '#4ADE80', // Green
          backgroundColor: 'transparent',
          borderWidth: 2.5,
          pointRadius: 2,
          pointBackgroundColor: '#4ADE80',
          data: [],
          tension: 0.3
        },
        {
          label: '습도',
          borderColor: '#60A5FA', // Blue
          backgroundColor: 'transparent',
          borderWidth: 2.5,
          pointRadius: 2,
          pointBackgroundColor: '#60A5FA',
          data: [],
          tension: 0.3
        },
        {
          label: 'CO',
          borderColor: '#93C5FD', // Light Blue
          backgroundColor: 'transparent',
          borderWidth: 2.5,
          pointRadius: 2,
          pointBackgroundColor: '#93C5FD',
          data: [],
          tension: 0.3
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false // Using custom HTML legends
        },
        tooltip: {
          mode: 'index',
          intersect: false
        }
      },
      scales: {
        x: {
          grid: {
            display: false
          },
          ticks: {
            font: {
              size: 8,
              weight: '600'
            },
            color: '#7E8B9B'
          }
        },
        y: {
          grid: {
            color: 'rgba(0, 0, 0, 0.04)'
          },
          ticks: {
            font: {
              size: 8,
              weight: '600'
            },
            color: '#7E8B9B',
            // Display customized Y-axis tick values specified by user: 0, 20, 45, 23, 38 etc.
            callback: function(value) {
              const targetTicks = [0, 20, 23, 38, 45, 60, 80, 100];
              if (targetTicks.includes(value)) {
                return value;
              }
              return null;
            }
          }
        }
      }
    }
  });
}

// Fetch live sensor data from our serverless Vercel function
async function fetchSensorData() {
  try {
    liveIndicator.className = 'live-indicator'; // Reset pulsation effect
    const response = await fetch('/api/sensor');
    if (!response.ok) {
      throw new Error(`HTTP Error: ${response.status}`);
    }
    const data = await response.json();
    if (data && data.length > 0) {
      updateDashboard(data);
    }
  } catch (error) {
    console.error("Failed to fetch sensor data:", error);
    liveIndicator.style.backgroundColor = '#F87171'; // Red indicator on disconnect
  }
}

// Format date into HH:MM:SS
function formatTimestamp(isoString) {
  if (!isoString) return '--:--:--';
  const d = new Date(isoString);
  return d.toLocaleTimeString('ko-KR', { hour12: false });
}

// Paint data to DOM
function updateDashboard(data) {
  const latest = data[0];
  
  // Custom columns mapping from sensor_logs2
  const temp = latest.temperture_c !== undefined ? latest.temperture_c : 0;
  const humid = latest.Humidity_Percent !== undefined ? latest.Humidity_Percent : 0;
  const co = latest.CO_ppm !== undefined ? latest.CO_ppm : 0;
  const statusCode = latest.status_code !== undefined ? latest.status_code : 0;
  const timeStr = formatTimestamp(latest.created_at);

  // 1. Update Card Values
  valTemp.textContent = temp.toFixed(1);
  valHumid.textContent = Math.round(humid);
  valCo.textContent = Math.round(co);

  // 2. Update Card Progress Bars
  // Temp (0 to 120°C)
  const tempPct = Math.min(100, Math.max(0, (temp / 120) * 100));
  barTemp.style.width = `${tempPct}%`;
  barTemp.className = temp >= 40.0 ? 'progress-bar bar-red' : 'progress-bar bar-green';
  statusTemp.textContent = temp >= 40.0 ? '주의 필요' : '편안';
  statusTemp.className = temp >= 40.0 ? 'card-status-text bar-red' : 'card-status-text temp-accent';

  // Humidity (0 to 100%)
  barHumid.style.width = `${humid}%`;
  const isHumidOk = (humid >= 60 && humid <= 63);
  barHumid.className = isHumidOk ? 'progress-bar bar-green' : 'progress-bar bar-yellow';
  statusHumid.textContent = isHumidOk ? '편안' : '건조/습함';

  // CO (0 to 600ppm)
  const coPct = Math.min(100, Math.max(0, (co / 600) * 100));
  barCo.style.width = `${coPct}%`;
  statusCo.textContent = co >= 100 ? '위험' : '안전';

  // 3. Update Chart.js Trend Graph (Display last 15 records in chronological order)
  const chartData = [...data.slice(0, 15)].reverse(); // Reverse for left-to-right chronological flow
  const chartLabels = chartData.map(row => {
    const time = new Date(row.created_at);
    return `${String(time.getHours()).padStart(2, '0')}:${String(time.getMinutes()).padStart(2, '0')}`;
  });
  
  trendChart.data.labels = chartLabels;
  trendChart.data.datasets[0].data = chartData.map(row => row.temperture_c);
  trendChart.data.datasets[1].data = chartData.map(row => row.Humidity_Percent);
  trendChart.data.datasets[2].data = chartData.map(row => row.CO_ppm);
  trendChart.update();

  // 4. Update Section 4: Recent Logs list matching user specifications
  logsList.innerHTML = '';
  
  // Format items using actual live data with requested textual layouts
  const logItems = [
    {
      msg: `온도 : ${temp.toFixed(1)}°C 하고 ${temp >= 40.0 ? '경가(경보)' : '정상'}`, 
      time: timeStr,
      isRed: temp >= 40.0
    },
    {
      msg: `습도 : CO ${Math.round(co)} ppm 안전 (습도 ${Math.round(humid)}%)`, 
      time: formatTimestamp(data[1] ? data[1].created_at : latest.created_at),
      isRed: false
    },
    {
      msg: `습도 (일산화탄소) ${statusCode === 2 ? '수묵!(위험감지)' : '안심 상태'}`, 
      time: formatTimestamp(data[2] ? data[2].created_at : latest.created_at),
      isRed: statusCode === 2
    }
  ];

  logItems.forEach(item => {
    const li = document.createElement('li');
    const msgClass = item.isRed ? 'log-msg danger-text' : 'log-msg';
    const timeClass = item.isRed ? 'log-time danger-text' : 'log-time';
    
    li.innerHTML = `
      <span class="${msgClass}">${item.msg}</span>
      <span class="${timeClass}">${item.time}</span>
    `;
    logsList.appendChild(li);
  });
}

// Initial Kickoff
initChart();
fetchSensorData();
setInterval(fetchSensorData, 5000); // 5 seconds polling
