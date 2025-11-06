<script lang="ts">
  import { onMount } from 'svelte';
  import ForecastChart from '../lib/ForecastChart.svelte';

  let city = 'New York';
  let loading = false;
  let error: string | null = null;
  let data: {
    city: string;
    country: string | null;
    latitude: number;
    longitude: number;
    temperature: number;
    unit: string;
    forecast?: Array<{ date: string; tmax: number; tmin: number }>;
  } | null = null;

  async function fetchTemperature(target?: string) {
    loading = true;
    error = null;
    data = null;
    try {
      const q = target?.trim() || city.trim();
      const res = await fetch(`/api/temperature?city=${encodeURIComponent(q)}`);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Request failed (${res.status})`);
      }
      data = await res.json();
    } catch (e: any) {
      error = e?.message || 'Unknown error';
    } finally {
      loading = false;
    }
  }

  function onSubmit(e: SubmitEvent) {
    e.preventDefault();
    fetchTemperature(city);
  }

  onMount(() => {
    fetchTemperature(city);
  });
</script>

<main>
  <h1>Temperature Dashboard</h1>

  <form on:submit|preventDefault={onSubmit} aria-label="Search city">
    <input
      type="text"
      name="city"
      bind:value={city}
      placeholder="Enter city (e.g., London)"
      aria-label="City"
    />
    <button type="submit" disabled={loading}>Fetch</button>
  </form>

  {#if loading}
    <p>Loading temperature…</p>
  {:else if error}
    <p style="color: #b00020">{error}</p>
  {:else if data}
    <section class="card">
      <h2>{data.city}{#if data.country}, {data.country}{/if}</h2>
      <p class="temp">{data.temperature}<span class="unit">{data.unit}</span></p>
      {#if data.country}
        <p class="country">{data.country}</p>
      {/if}
      <p class="coords">{data.latitude.toFixed(3)}, {data.longitude.toFixed(3)}</p>
    </section>

    {#if data.forecast && data.forecast.length}
      <section class="card">
        <h3>Next 4 Days</h3>
        <ForecastChart items={data.forecast} />
        <ul class="forecast">
          {#each data.forecast as d}
            <li>
              <span class="date">{new Date(d.date + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</span>
              <span class="min">{Math.round(d.tmin)}°C</span>
              <span class="max">{Math.round(d.tmax)}°C</span>
            </li>
          {/each}
        </ul>
      </section>
    {/if}
  {/if}
</main>

<style>
  main {
    max-width: 720px;
    margin: 2rem auto;
    padding: 0 1rem;
    font-family: system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial,
      Apple Color Emoji, Segoe UI Emoji;
  }
  h1 {
    font-size: 1.75rem;
    margin-bottom: 1rem;
  }
  form {
    display: flex;
    gap: 0.5rem;
    margin-bottom: 1rem;
  }
  input[type='text'] {
    flex: 1;
    padding: 0.6rem 0.75rem;
    border: 1px solid #ccc;
    border-radius: 8px;
    font-size: 1rem;
  }
  button {
    padding: 0.6rem 1rem;
    border: none;
    background: #0ea5e9;
    color: white;
    border-radius: 8px;
    cursor: pointer;
  }
  button:disabled {
    opacity: 0.7;
    cursor: default;
  }
  .card {
    border: 1px solid #e5e7eb;
    border-radius: 12px;
    padding: 1rem;
    background: #fff;
    box-shadow: 0 1px 2px rgba(0,0,0,0.04);
    }
  .temp {
    font-size: 3rem;
    margin: 0.25rem 0;
    font-weight: 700;
  }
  .unit {
    font-size: 1.25rem;
    margin-left: 0.25rem;
    color: #6b7280;
  }
  .coords {
    color: #6b7280;
    font-size: 0.9rem;
  }
  .country {
    margin: 0.25rem 0 0.25rem;
    color: #374151;
    font-size: 0.95rem;
  }
  h3 {
    margin: 0 0 0.5rem 0;
    font-size: 1.1rem;
  }
  .forecast {
    margin: 0.75rem 0 0 0;
    padding: 0;
    list-style: none;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.5rem 1rem;
  }
  .forecast li {
    display: grid;
    grid-template-columns: 1fr auto auto;
    gap: 0.75rem;
    align-items: center;
    font-size: 0.95rem;
  }
  .forecast .date { color: #374151; }
  .forecast .min { color: #3b82f6; }
  .forecast .max { color: #ef4444; }
</style>
