const elements = {
  searchForm: document.getElementById("searchForm"),
  cityInput: document.getElementById("cityInput"),
  refreshButton: document.getElementById("refreshButton"),
  statusMessage: document.getElementById("statusMessage"),
  loaderOverlay: document.getElementById("loaderOverlay"),
  cityName: document.getElementById("cityName"),
  currentDate: document.getElementById("currentDate"),
  temperature: document.getElementById("temperature"),
  condition: document.getElementById("condition"),
  feelsLike: document.getElementById("feelsLike"),
  mainWeatherIcon: document.getElementById("mainWeatherIcon"),
  todayHigh: document.getElementById("todayHigh"),
  todayLow: document.getElementById("todayLow"),
  sunrise: document.getElementById("sunrise"),
  sunset: document.getElementById("sunset"),
  timezone: document.getElementById("timezone"),
  humidity: document.getElementById("humidity"),
  windSpeed: document.getElementById("windSpeed"),
  pressure: document.getElementById("pressure"),
  visibility: document.getElementById("visibility"),
  forecastGrid: document.getElementById("forecastGrid"),
  updatedTime: document.getElementById("updatedTime")
};

const DEFAULT_CITY = "Colombo";
let currentLocation = null;

const weatherCodes = {
  0: ["Clear sky", "fa-sun"],
  1: ["Mainly clear", "fa-cloud-sun"],
  2: ["Partly cloudy", "fa-cloud-sun"],
  3: ["Overcast", "fa-cloud"],
  45: ["Foggy", "fa-smog"],
  48: ["Rime fog", "fa-smog"],
  51: ["Light drizzle", "fa-cloud-rain"],
  53: ["Drizzle", "fa-cloud-rain"],
  55: ["Heavy drizzle", "fa-cloud-showers-heavy"],
  56: ["Freezing drizzle", "fa-cloud-rain"],
  57: ["Heavy freezing drizzle", "fa-cloud-showers-heavy"],
  61: ["Light rain", "fa-cloud-rain"],
  63: ["Rain", "fa-cloud-showers-heavy"],
  65: ["Heavy rain", "fa-cloud-showers-heavy"],
  66: ["Freezing rain", "fa-cloud-rain"],
  67: ["Heavy freezing rain", "fa-cloud-showers-heavy"],
  71: ["Light snow", "fa-snowflake"],
  73: ["Snow", "fa-snowflake"],
  75: ["Heavy snow", "fa-snowflake"],
  77: ["Snow grains", "fa-snowflake"],
  80: ["Rain showers", "fa-cloud-sun-rain"],
  81: ["Heavy showers", "fa-cloud-showers-heavy"],
  82: ["Violent showers", "fa-cloud-bolt"],
  85: ["Snow showers", "fa-snowflake"],
  86: ["Heavy snow showers", "fa-snowflake"],
  95: ["Thunderstorm", "fa-cloud-bolt"],
  96: ["Thunderstorm with hail", "fa-cloud-bolt"],
  99: ["Severe thunderstorm", "fa-cloud-bolt"]
};

function setLoading(isLoading) {
  elements.loaderOverlay.classList.toggle("active", isLoading);
  elements.loaderOverlay.setAttribute("aria-hidden", String(!isLoading));
}

function showMessage(text, type = "error") {
  elements.statusMessage.textContent = text;
  elements.statusMessage.className = `status-message ${type}`;

  window.clearTimeout(showMessage.timeoutId);
  showMessage.timeoutId = window.setTimeout(() => {
    elements.statusMessage.className = "status-message";
  }, 4000);
}

function getWeatherInfo(code) {
  return weatherCodes[code] ?? ["Unknown conditions", "fa-cloud"];
}

function formatTime(isoString, timeZone) {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone
  }).format(new Date(isoString));
}

function formatFullDate(dateValue, timeZone) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone
  }).format(new Date(dateValue));
}

function formatShortDate(dateValue, timeZone) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone
  }).format(new Date(dateValue));
}

function formatDay(dateValue, timeZone) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    timeZone
  }).format(new Date(dateValue));
}

async function geocodeCity(city) {
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.searchParams.set("name", city);
  url.searchParams.set("count", "1");
  url.searchParams.set("language", "en");
  url.searchParams.set("format", "json");

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Location service is currently unavailable.");
  }

  const data = await response.json();

  if (!data.results?.length) {
    throw new Error("City not found. Check the spelling and try again.");
  }

  return data.results[0];
}

async function fetchWeather(location) {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", location.latitude);
  url.searchParams.set("longitude", location.longitude);
  url.searchParams.set(
    "current",
    "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,surface_pressure,wind_speed_10m,visibility"
  );
  url.searchParams.set(
    "daily",
    "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max"
  );
  url.searchParams.set("temperature_unit", "celsius");
  url.searchParams.set("wind_speed_unit", "kmh");
  url.searchParams.set("timezone", "auto");
  url.searchParams.set("forecast_days", "6");

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Weather data could not be loaded.");
  }

  return response.json();
}

function renderCurrentWeather(location, weather) {
  const current = weather.current;
  const daily = weather.daily;
  const [description, iconClass] = getWeatherInfo(current.weather_code);
  const countryText = location.country ? `, ${location.country}` : "";

  elements.cityName.textContent = `${location.name}${countryText}`;
  elements.currentDate.textContent = formatFullDate(current.time, weather.timezone);
  elements.temperature.textContent = Math.round(current.temperature_2m);
  elements.condition.textContent = description;
  elements.feelsLike.textContent = Math.round(current.apparent_temperature);
  elements.mainWeatherIcon.innerHTML = `<i class="fa-solid ${iconClass}"></i>`;
  elements.todayHigh.textContent = `${Math.round(daily.temperature_2m_max[0])}°`;
  elements.todayLow.textContent = `${Math.round(daily.temperature_2m_min[0])}°`;
  elements.sunrise.textContent = formatTime(daily.sunrise[0], weather.timezone);
  elements.sunset.textContent = formatTime(daily.sunset[0], weather.timezone);
  elements.timezone.textContent = weather.timezone;
  elements.humidity.textContent = `${Math.round(current.relative_humidity_2m)}%`;
  elements.windSpeed.textContent = `${Math.round(current.wind_speed_10m)} km/h`;
  elements.pressure.textContent = `${Math.round(current.surface_pressure)} hPa`;
  elements.visibility.textContent = `${(current.visibility / 1000).toFixed(1)} km`;
  elements.updatedTime.textContent = `Updated ${formatTime(current.time, weather.timezone)}`;
}

function renderForecast(weather) {
  const daily = weather.daily;
  const cards = [];

  for (let index = 1; index < Math.min(daily.time.length, 6); index += 1) {
    const [description, iconClass] = getWeatherInfo(daily.weather_code[index]);

    cards.push(`
      <article class="forecast-card" title="${description}">
        <p class="forecast-day">${formatDay(daily.time[index], weather.timezone)}</p>
        <p class="forecast-date">${formatShortDate(daily.time[index], weather.timezone)}</p>
        <div class="forecast-icon">
          <i class="fa-solid ${iconClass}"></i>
        </div>
        <p>
          <span class="forecast-temp">${Math.round(daily.temperature_2m_max[index])}°</span>
          <span class="forecast-low">${Math.round(daily.temperature_2m_min[index])}°</span>
        </p>
        <p class="rain-chance">
          <i class="fa-solid fa-droplet"></i>
          ${daily.precipitation_probability_max[index] ?? 0}%
        </p>
      </article>
    `);
  }

  elements.forecastGrid.innerHTML = cards.join("");
}

async function loadCityWeather(city) {
  setLoading(true);

  try {
    const location = await geocodeCity(city);
    const weather = await fetchWeather(location);

    currentLocation = location;
    renderCurrentWeather(location, weather);
    renderForecast(weather);
    elements.cityInput.value = "";
    showMessage(`Weather updated for ${location.name}.`, "success");
  } catch (error) {
    console.error(error);
    showMessage(error.message || "Something went wrong. Please try again.");
  } finally {
    setLoading(false);
  }
}

elements.searchForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const city = elements.cityInput.value.trim();

  if (!city) {
    showMessage("Please enter a city name.");
    elements.cityInput.focus();
    return;
  }

  loadCityWeather(city);
});

elements.refreshButton.addEventListener("click", () => {
  if (currentLocation) {
    loadCityWeather(currentLocation.name);
  } else {
    loadCityWeather(DEFAULT_CITY);
  }
});

loadCityWeather(DEFAULT_CITY);
