<script lang="ts">
  import { onMount, onDestroy } from 'svelte';

  export let items: Array<{ date: string; tmax: number; tmin: number }> = [];

  let container: HTMLDivElement;
  let svg: SVGSVGElement;
  let d3: any; // loaded dynamically in the browser
  let ro: ResizeObserver | null = null;

  let width = 640;
  let height = 280;
  const margin = { top: 16, right: 20, bottom: 32, left: 40 };

  function draw() {
    if (!d3 || !svg || !items?.length) return;

    const w = Math.max(320, container.clientWidth);
    const h = height;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.innerHTML = '';

    const innerW = w - margin.left - margin.right;
    const innerH = h - margin.top - margin.bottom;

    const g = d3
      .select(svg)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const parseDate = (d: string) => new Date(d + 'T00:00:00');
    const data = items.map((d) => ({
      date: parseDate(d.date),
      tmax: d.tmax,
      tmin: d.tmin
    }));

    const x = d3
      .scaleUtc()
      .domain(d3.extent(data, (d: any) => d.date))
      .range([0, innerW]);

    const ymin = Math.min(...data.map((d) => d.tmin));
    const ymax = Math.max(...data.map((d) => d.tmax));
    const pad = Math.max(1, Math.round((ymax - ymin) * 0.1));
    const y = d3.scaleLinear().domain([ymin - pad, ymax + pad]).nice().range([innerH, 0]);

    const xAxis = d3.axisBottom(x).ticks(data.length).tickFormat(d3.timeFormat('%a %d') as any);
    const yAxis = d3.axisLeft(y).ticks(6).tickFormat((d: any) => `${d}°C`);

    g.append('g').attr('transform', `translate(0,${innerH})`).call(xAxis as any);
    g.append('g').call(yAxis as any);

    const line = d3
      .line()
      .x((d: any) => x(d.date))
      .y((d: any) => y(d.value));

    const maxSeries = data.map((d) => ({ date: d.date, value: d.tmax }));
    const minSeries = data.map((d) => ({ date: d.date, value: d.tmin }));

    g.append('path')
      .datum(minSeries)
      .attr('fill', 'none')
      .attr('stroke', '#3b82f6')
      .attr('stroke-width', 2)
      .attr('d', line as any);

    g.append('path')
      .datum(maxSeries)
      .attr('fill', 'none')
      .attr('stroke', '#ef4444')
      .attr('stroke-width', 2)
      .attr('d', line as any);

    // Legend
    const legend = g.append('g').attr('transform', `translate(${innerW - 120}, 0)`);
    const entries = [
      { color: '#ef4444', label: 'Max' },
      { color: '#3b82f6', label: 'Min' }
    ];
    entries.forEach((e, i) => {
      const L = legend.append('g').attr('transform', `translate(0, ${i * 18})`);
      L.append('line').attr('x1', 0).attr('y1', 6).attr('x2', 20).attr('y2', 6).attr('stroke', e.color).attr('stroke-width', 2);
      L.append('text').attr('x', 26).attr('y', 9).attr('font-size', 12).attr('fill', '#374151').text(e.label);
    });
  }

  async function ensureD3() {
    if (d3) return d3;
    // Use CDN ESM build to avoid local dependency installation
    d3 = await import('https://cdn.jsdelivr.net/npm/d3@7/+esm');
    return d3;
  }

  function handleResize() {
    width = container?.clientWidth || width;
    draw();
  }

  onMount(async () => {
    await ensureD3();
    ro = new ResizeObserver(handleResize);
    ro.observe(container);
    draw();
  });

  onDestroy(() => {
    ro?.disconnect();
  });

  $: if (items && d3 && svg) {
    draw();
  }
</script>

<div bind:this={container} class="chart-wrap">
  <svg bind:this={svg} role="img" aria-label="4 day temperature chart"></svg>
</div>

<style>
  .chart-wrap {
    width: 100%;
    border: 1px solid #e5e7eb;
    border-radius: 12px;
    background: #fff;
    overflow: hidden;
  }
  svg {
    display: block;
    width: 100%;
    height: auto;
  }
</style>

