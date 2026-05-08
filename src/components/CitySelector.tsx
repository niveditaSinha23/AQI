"use client";

type CitySelectorProps = {
  cities: string[];
  value: string;
  onChange: (city: string) => void;
};

export function CitySelector({ cities, value, onChange }: CitySelectorProps) {
  return (
    <label className="controls" htmlFor="city-select">
      <span className="muted">City</span>
      <select id="city-select" value={value} onChange={(event) => onChange(event.target.value)}>
        {cities.map((city) => (
          <option key={city} value={city}>
            {city}
          </option>
        ))}
      </select>
    </label>
  );
}
