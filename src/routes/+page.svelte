<script lang="ts">
  import { onMount } from 'svelte';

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
      <p class="coords">{data.latitude.toFixed(3)}, {data.longitude.toFixed(3)}</p>
    </section>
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
</style>
