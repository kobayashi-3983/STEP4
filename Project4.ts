document.addEventListener("DOMContentLoaded", () => {
  // ---------- 1. DOM ----------
  const cityInput = document.getElementById('city-input') as HTMLInputElement;
  const searchBtn = document.getElementById('search-btn') as HTMLButtonElement;
  const currentWeatherEl = document.getElementById('current-weather') as HTMLDivElement;
  const forecastEl = document.getElementById('forecast') as HTMLDivElement;

  // ---------- 2. API情報 ----------
  const GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search"; 
  const WEATHER_URL = "https://api.open-meteo.com/v1/forecast";         

  // ---------- 3. 緯度経度を取得 ----------
  const getCoords = async (city: string) => {
    const res = await fetch(`${GEOCODE_URL}?name=${encodeURIComponent(city)}&count=1&language=ja`);
    if (!res.ok) throw new Error("位置情報の取得に失敗しました");
    const data = await res.json();
    if (!data.results || data.results.length === 0) throw new Error("都市が見つかりません");
    return data.results[0]; // { latitude, longitude, name, country }
  };

  // ---------- 4. 天気取得 ----------
  const fetchForecast = async (city: string) => {
    try {
      currentWeatherEl.innerHTML = "<p>読み込み中...</p>";
      forecastEl.innerHTML = "<p>読み込み中...</p>";

      const location = await getCoords(city);
      const { latitude, longitude } = location;

      const res = await fetch(
        `${WEATHER_URL}?latitude=${latitude}&longitude=${longitude}&daily=temperature_2m_max,temperature_2m_min,weathercode&timezone=Asia%2FTokyo`
      );
      if (!res.ok) throw new Error(`予報データ取得エラー (${res.status})`);

      const data = await res.json();
      const daily = data.daily;

      // ---------- 今日の天気 ----------
      const todayTempMax = daily.temperature_2m_max[0];
      const todayTempMin = daily.temperature_2m_min[0];
      const todayCode = daily.weathercode[0];
      const todayDesc = getWeatherDescription(todayCode);
      const todayIcon = getWeatherIcon(todayCode);

      currentWeatherEl.innerHTML = `<div class="today-container">
        <h3>今日の天気 (${location.name})</h3>
        <p><span class="temp">${todayIcon} ${todayDesc}</span></p>
        <p>最低:<span class="temp-min"> ${todayTempMin}℃</span> / 最高:<span class="temp-max"> ${todayTempMax}℃</span></p>
      </div>`;

      // ---------- 5日間予報 ----------
      let html = "";
      for (let i = 0; i < daily.time.length; i++) {
        const date = new Date(daily.time[i]).toLocaleDateString("ja-JP", {
          weekday: "short",
          month: "numeric",
          day: "numeric",
        });
        const day = new Date(daily.time[i]).getDay(); // 0=日,1=月,...,6=土
        let dayClass = "";
        if (day === 0) dayClass = "sunday";
        else if (day === 6) dayClass = "saturday";

        const max = daily.temperature_2m_max[i];
        const min = daily.temperature_2m_min[i];
        const desc = getWeatherDescription(daily.weathercode[i]);
        const icon = getWeatherIcon(daily.weathercode[i]);

        html += `
          <div class="forecast-card">
            <h4 class="${dayClass}">${date}</h4>
            <p>${icon} ${desc}</p>
            <p><span class="temp-min">${min}℃</span> / <span class="temp-max">${max}℃</span></p>
          </div>
        `;
      }

      forecastEl.innerHTML = html;

    } catch (err: any) {
      console.error(err);
      currentWeatherEl.innerHTML = "<p>今日の天気の取得に失敗しました</p>";
      forecastEl.innerHTML = "<p>予報データの取得に失敗しました</p>";
    }
  };

  // ---------- 天気コード → 日本語 ----------
  const getWeatherDescription = (code: number): string => {
    const map: Record<number, string> = {
      0: "快晴", 1: "晴れ", 2: "一部曇り", 3: "曇り",
      45: "霧", 48: "霧氷", 51: "霧雨（弱）", 53: "霧雨（中）",
      55: "霧雨（強）", 61: "小雨", 63: "雨", 65: "強い雨",
      71: "小雪", 73: "雪", 75: "強い雪", 95: "雷雨", 99: "激しい雷雨"
    };
    return map[code] || "不明";
  };

  const getWeatherIcon = (code: number): string => {
    const map: Record<number, string> = {
      0: "☀️", 1: "☀️", 2: "⛅️", 3: "☁️", 45: "🌁", 48: "🌁",
      51: "🌧️", 53: "🌧️", 55: "🌧️", 61: "☔", 63: "☔", 65: "☔",
      71: "❄️", 73: "❄️", 75: "❄️", 95: "⛈️", 99: "⛈️"
    };
    return map[code] || "❓";
  };

  // ---------- イベント ----------
  const searchForecastWeather = () => {
    const city = cityInput.value.trim();
    if (!city) {
      alert("都市名を入力してください");
      return;
    }
    fetchForecast(city);
  };

  searchBtn.addEventListener("click", searchForecastWeather);
  cityInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") searchForecastWeather();
  });
});
