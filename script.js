// ====== CONFIG ======
const API_KEY = "add your api key here"; // get your free API key from https://openweathermap.org/api
const API_URL = "https://api.openweathermap.org/data/2.5/weather";

// ====== ELEMENTS ======
const body = document.body;
const unitSwitch = document.getElementById("unitSwitch");
const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const geoBtn = document.getElementById("geoBtn");
const card = document.getElementById("card");
const toast = document.getElementById("toast");

const iconImg = document.getElementById("icon");
const tempEl = document.getElementById("temp");
const descEl = document.getElementById("desc");
const cityNameEl = document.getElementById("cityName");
const dateStrEl = document.getElementById("dateStr");
const feelsEl = document.getElementById("feels");
const humidityEl = document.getElementById("humidity");
const windEl = document.getElementById("wind");
const pressureEl = document.getElementById("pressure");
const visibilityEl = document.getElementById("visibility");
const cloudsEl = document.getElementById("clouds");
const sunriseEl = document.getElementById("sunrise");
const sunsetEl = document.getElementById("sunset");
const updatedAtEl = document.getElementById("updatedAt");

// ====== STATE ======
const state = {
  unit: localStorage.getItem("wp_unit") || "metric", // metric or imperial
  lastCity: localStorage.getItem("wp_lastCity") || "Delhi",
};

// initialize unit toggle UI
unitSwitch.checked = state.unit === "imperial";

// ====== HELPERS ======
const showToast = (msg) => {
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2000);
};

const toTime = (unix, tzOffset) => {
  const date = new Date((unix + tzOffset) * 1000);
  return date.toUTCString().match(/\d{2}:\d{2}/)?.[0] ?? "";
};

const formatDate = (unix, tzOffset) => {
  const date = new Date((unix + tzOffset) * 1000);
  return date.toUTCString().replace("GMT", "UTC");
};

const setThemeByWeather = (main) => {
  const key = (main || "").toLowerCase();
  body.classList.remove(
    "theme-clear","theme-clouds","theme-rain","theme-snow",
    "theme-thunderstorm","theme-mist","theme-haze","theme-fog"
  );
  if (key.includes("thunder")) body.classList.add("theme-thunderstorm");
  else if (key.includes("drizzle") || key.includes("rain")) body.classList.add("theme-rain");
  else if (key.includes("snow")) body.classList.add("theme-snow");
  else if (key.includes("mist") || key.includes("haze") || key.includes("fog")) body.classList.add("theme-mist");
  else if (key.includes("cloud")) body.classList.add("theme-clouds");
  else body.classList.add("theme-clear");
};

const setLoading = (isLoading) => {
  card.classList.toggle("loading", isLoading);
};

// Convert units helpers
const tempWithUnit = (t) => `${Math.round(t)}°`;
const speedWithUnit = (s) => state.unit === "metric" ? `${s} m/s` : `${s} mph`;

// ====== CORE ======
async function fetchWeatherByCity(city) {
  if (!city) return;
  setLoading(true);
  try {
    const url = `${API_URL}?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=${state.unit}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("City not found");
    const data = await res.json();
    renderWeather(data);
    state.lastCity = data.name;
    localStorage.setItem("wp_lastCity", state.lastCity);
  } catch (err) {
    showToast(err.message || "Something went wrong");
  } finally {
    setLoading(false);
  }
}

async function fetchWeatherByGeo(lat, lon) {
  setLoading(true);
  try {
    const url = `${API_URL}?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=${state.unit}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Location not found");
    const data = await res.json();
    renderWeather(data);
    state.lastCity = data.name;
    localStorage.setItem("wp_lastCity", state.lastCity);
  } catch (err) {
    showToast(err.message || "Unable to fetch location weather");
  } finally {
    setLoading(false);
  }
}

function renderWeather(data) {
  const { name, sys, weather, main, wind, visibility, clouds, dt, timezone } = data;
  const w = weather?.[0] || {};
  const icon = w.icon ? `https://openweathermap.org/img/wn/${w.icon}@2x.png` : "";
  iconImg.src = icon;
  iconImg.alt = w.description || "Weather icon";

  tempEl.textContent = tempWithUnit(main.temp);
  descEl.textContent = w.description || "--";
  cityNameEl.textContent = `${name}, ${sys.country}`;
  dateStrEl.textContent = formatDate(dt, timezone);

  feelsEl.textContent = tempWithUnit(main.feels_like);
  humidityEl.textContent = `${main.humidity}%`;
  windEl.textContent = speedWithUnit(wind.speed);
  pressureEl.textContent = `${main.pressure} hPa`;
  visibilityEl.textContent = `${Math.round((visibility || 0)/1000)} km`;
  cloudsEl.textContent = `${clouds.all}%`;
  sunriseEl.textContent = toTime(sys.sunrise, timezone);
  sunsetEl.textContent = toTime(sys.sunset, timezone);
  updatedAtEl.textContent = new Date().toLocaleTimeString();

  setThemeByWeather(w.main || "");
}

// ====== EVENTS ======
searchBtn.addEventListener("click", () => fetchWeatherByCity(cityInput.value.trim()));
cityInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") fetchWeatherByCity(cityInput.value.trim());
});

document.querySelectorAll(".chip").forEach(chip => {
  chip.addEventListener("click", () => {
    const city = chip.getAttribute("data-city");
    cityInput.value = city;
    fetchWeatherByCity(city);
  });
});

geoBtn.addEventListener("click", () => {
  if (!navigator.geolocation) {
    showToast("Geolocation not supported");
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const { latitude, longitude } = pos.coords;
      fetchWeatherByGeo(latitude, longitude);
    },
    () => showToast("Permission denied for location")
  );
});

unitSwitch.addEventListener("change", async () => {
  state.unit = unitSwitch.checked ? "imperial" : "metric";
  localStorage.setItem("wp_unit", state.unit);
  // re-fetch current city with new units
  if (state.lastCity) fetchWeatherByCity(state.lastCity);
});

// ====== INIT ======
(function init(){
  cityInput.value = state.lastCity;
  // Show initial skeleton & fetch
  setLoading(true);
  fetchWeatherByCity(state.lastCity);
})();
