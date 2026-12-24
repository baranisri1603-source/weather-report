import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import './App.css';

function getConditions(code, isDay = true) {
  if (code === 0) return { label: 'Clear sky', icon: isDay ? '☀️' : '🌙' };
  if (code === 1) return { label: 'Mainly clear', icon: isDay ? '🌤️' : '🌙' };
  if (code === 2) return { label: 'Partly cloudy', icon: '⛅' };
  if (code === 3) return { label: 'Overcast', icon: '☁️' };
  if (code === 45 || code === 48) return { label: 'Foggy', icon: '🌫️' };
  if ([51, 53, 55, 56, 57].includes(code)) return { label: 'Drizzle', icon: '🌦️' };
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
    return { label: 'Rain showers', icon: '🌧️' };
  }
  if ([71, 73, 75, 77, 85, 86].includes(code)) return { label: 'Snowfall', icon: '❄️' };
  if ([95, 96, 99].includes(code)) return { label: 'Thunderstorm', icon: '⛈️' };
  return { label: 'Changing conditions', icon: '🌡️' };
}

function formatForecastDay(date) {
  return new Intl.DateTimeFormat('en', { weekday: 'short' }).format(
    new Date(`${date}T12:00:00`)
  );
}

function Weather() {
  const [city, setCity] = useState('');
  const [weather, setWeather] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const activeController = useRef(null);
  const requestId = useRef(0);

  useEffect(
    () => () => {
      requestId.current += 1;
      activeController.current?.abort();
    },
    []
  );

  async function searchWeather(event) {
    event.preventDefault();
    const searchTerm = city.trim();

    if (!searchTerm) {
      setError('Enter a city name to see its weather.');
      return;
    }

    activeController.current?.abort();
    const controller = new AbortController();
    activeController.current = controller;
    const currentRequestId = ++requestId.current;
    setLoading(true);
    setError('');

    try {
      const locationResponse = await axios.get(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          searchTerm
        )}&count=1&language=en&format=json`,
        { signal: controller.signal }
      );
      const location = locationResponse.data.results?.[0];

      if (!location) {
        throw new Error('We couldn’t find that city. Check the spelling and try again.');
      }

      const forecastResponse = await axios.get(
        `https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5`,
        { signal: controller.signal }
      );

      if (requestId.current === currentRequestId) {
        setWeather({ location, ...forecastResponse.data });
      }
    } catch (requestError) {
      if (
        controller.signal.aborted ||
        requestError.code === 'ERR_CANCELED' ||
        requestId.current !== currentRequestId
      ) {
        return;
      }

      setError(
        requestError instanceof Error && !axios.isAxiosError(requestError)
          ? requestError.message
          : 'Weather data is temporarily unavailable. Please try again.'
      );
    } finally {
      if (requestId.current === currentRequestId) {
        setLoading(false);
      }
    }
  }

  const current = weather?.current;
  const conditions = current
    ? getConditions(current.weather_code, current.is_day === 1)
    : null;

  return (
    <main className="weather-app">
      <header className="topbar">
        <a className="brand" href={`${process.env.PUBLIC_URL || ''}/`} aria-label="Skyward home">
          <span className="brand-mark" aria-hidden="true">✳</span>
          <span>skyward</span>
        </a>
        <p className="topbar-note">A little clarity for your day</p>
      </header>

      <section className="intro" aria-labelledby="page-title">
        <p className="eyebrow">YOUR WEATHER, AT A GLANCE</p>
        <h1 id="page-title">Find your forecast.</h1>
        <p className="intro-copy">
          A fresh look at the weather, wherever you are.
        </p>

        <form className="search-form" onSubmit={searchWeather} role="search">
          <label className="sr-only" htmlFor="city-search">Search for a city</label>
          <span className="search-icon" aria-hidden="true">⌕</span>
          <input
            id="city-search"
            type="search"
            placeholder="Search any city..."
            value={city}
            onChange={(event) => setCity(event.target.value)}
            autoComplete="off"
          />
          <button type="submit" disabled={loading}>
            {loading ? 'Searching…' : 'Search'}
          </button>
        </form>
        {error && <p className="error-message" role="alert">{error}</p>}
      </section>

      {loading && (
        <p className="loading-message" role="status">Finding the latest forecast…</p>
      )}

      {weather && current && (
        <section className="weather-results" aria-label="Weather report" aria-live="polite">
          <article className="current-card">
            <div className="current-copy">
              <p className="card-kicker">CURRENT WEATHER</p>
              <h2>{weather.location.name}</h2>
              <p className="location-detail">
                {[weather.location.admin1, weather.location.country].filter(Boolean).join(', ')}
              </p>
              <p className="current-condition">{conditions.label}</p>
              <p className="feels-like">
                Feels like {Math.round(current.apparent_temperature)}°
              </p>
            </div>
            <div className="temperature-display">
              <span className="weather-icon" role="img" aria-label={conditions.label}>
                {conditions.icon}
              </span>
              <p className="temperature">
                {Math.round(current.temperature_2m)}
                <span>°</span>
              </p>
              <p className="temperature-unit">CELSIUS</p>
            </div>
            <div className="weather-details">
              <div className="detail-item">
                <span className="detail-icon" aria-hidden="true">↗</span>
                <span className="detail-label">WIND</span>
                <strong>{Math.round(current.wind_speed_10m)} <small>km/h</small></strong>
              </div>
              <div className="detail-item">
                <span className="detail-icon" aria-hidden="true">◌</span>
                <span className="detail-label">HUMIDITY</span>
                <strong>{current.relative_humidity_2m}<small>%</small></strong>
              </div>
              <div className="detail-item">
                <span className="detail-icon" aria-hidden="true">⌁</span>
                <span className="detail-label">PRECIPITATION</span>
                <strong>{current.precipitation}<small> mm</small></strong>
              </div>
            </div>
          </article>

          <section className="forecast-section" aria-labelledby="forecast-title">
            <div className="section-heading">
              <div>
                <p className="eyebrow">PLAN AHEAD</p>
                <h2 id="forecast-title">5-day forecast</h2>
              </div>
              <p className="forecast-unit">HIGH / LOW · °C</p>
            </div>
            <div className="forecast-grid">
              {weather.daily.time.map((date, index) => {
                const dayConditions = getConditions(weather.daily.weather_code[index]);
                return (
                  <article className="forecast-card" key={date}>
                    <p className="forecast-day">{formatForecastDay(date)}</p>
                    <span className="forecast-icon" role="img" aria-label={dayConditions.label}>
                      {dayConditions.icon}
                    </span>
                    <p className="forecast-condition">{dayConditions.label}</p>
                    <p className="forecast-temperatures">
                      <strong>{Math.round(weather.daily.temperature_2m_max[index])}°</strong>
                      <span>{Math.round(weather.daily.temperature_2m_min[index])}°</span>
                    </p>
                  </article>
                );
              })}
            </div>
          </section>
          <p className="attribution">
            Weather data by <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>
          </p>
        </section>
      )}

      {!weather && !loading && !error && (
        <div className="empty-state">
          <span className="empty-icon" aria-hidden="true">☀️</span>
          <p>Your next forecast is just around the corner.</p>
          <span>Search for a city to get started.</span>
        </div>
      )}

      <footer className="page-footer">
        <span>Made for brighter days</span>
        <span className="footer-sun" aria-hidden="true">✳</span>
      </footer>
    </main>
  );
}

export default Weather;
