<script lang="ts">
  import { onMount, onDestroy } from 'svelte';

  export let items: Array<{ date: string; tmax: number; tmin: number }> = [];

  let container: HTMLDivElement;
  let svg: SVGSVGElement;
  let d3: any; // loaded dynamically in the browser
  let ro: ResizeObserver | null = null;

  let width = 640;
  let height = 300;
  const margin = { top: 18, right: 24, bottom: 36, left: 44 };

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

    // Gridlines
    const gridY = d3
      .axisLeft(y)
      .ticks(6)
      .tickSize(-innerW)
      .tickFormat(() => '');

    g.append('g')
      .attr('class', 'grid-y')
      .call(gridY as any)
      .selectAll('line')
      .attr('stroke', '#e5e7eb');
    g.select('.grid-y').select('.domain').remove();

    g.append('g').attr('transform', `translate(0,${innerH})`).call(xAxis as any);
    g.append('g').call(yAxis as any);

    const curve = d3.curveMonotoneX;
    const line = d3
      .line()
      .curve(curve)
      .x((d: any) => x(d.date))
      .y((d: any) => y(d.value));

    const ribbonArea = d3
      .area()
      .curve(curve)
      .x((d: any) => x(d.date))
      .y0((d: any) => y(d.tmin))
      .y1((d: any) => y(d.tmax));

    const maxSeries = data.map((d) => ({ date: d.date, value: d.tmax }));
    const minSeries = data.map((d) => ({ date: d.date, value: d.tmin }));

    // defs: gradient for area
    const defs = d3.select(svg).append('defs');
    const grad = defs
      .append('linearGradient')
      .attr('id', 'tempRibbon')
      .attr('x1', '0%')
      .attr('x2', '0%')
      .attr('y1', '0%')
      .attr('y2', '100%');
    grad.append('stop').attr('offset', '0%').attr('stop-color', '#ef4444').attr('stop-opacity', 0.25);
    grad.append('stop').attr('offset', '100%').attr('stop-color', '#3b82f6').attr('stop-opacity', 0.25);

    // Area between min and max
    g.append('path')
      .datum(data)
      .attr('fill', 'url(#tempRibbon)')
      .attr('d', ribbonArea as any);

    // Lines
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

    // Points
    g.selectAll('.dot-min')
      .data(minSeries)
      .enter()
      .append('circle')
      .attr('class', 'dot-min')
      .attr('r', 3)
      .attr('cx', (d: any) => x(d.date))
      .attr('cy', (d: any) => y(d.value))
      .attr('fill', '#3b82f6');

    g.selectAll('.dot-max')
      .data(maxSeries)
      .enter()
      .append('circle')
      .attr('class', 'dot-max')
      .attr('r', 3)
      .attr('cx', (d: any) => x(d.date))
      .attr('cy', (d: any) => y(d.value))
      .attr('fill', '#ef4444');

    // Legend
    const legend = g.append('g').attr('transform', `translate(${innerW - 130}, 4)`);
    const entries = [
      { color: '#ef4444', label: 'Max' },
      { color: '#3b82f6', label: 'Min' }
    ];
    const legendBox = legend
      .append('rect')
      .attr('x', -8)
      .attr('y', -8)
      .attr('rx', 6)
      .attr('ry', 6)
      .attr('width', 120)
      .attr('height', 40)
      .attr('fill', 'rgba(255,255,255,0.8)')
      .attr('stroke', '#e5e7eb');
    entries.forEach((e, i) => {
      const L = legend.append('g').attr('transform', `translate(0, ${i * 18})`);
      L.append('line')
        .attr('x1', 0)
        .attr('y1', 6)
        .attr('x2', 20)
        .attr('y2', 6)
        .attr('stroke', e.color)
        .attr('stroke-width', 2);
      L.append('text')
        .attr('x', 26)
        .attr('y', 9)
        .attr('font-size', 12)
        .attr('fill', '#374151')
        .text(e.label);
    });

    // Tooltip
    const focus = g.append('g').style('display', 'none');
    focus.append('line').attr('class', 'focus-x').attr('y1', 0).attr('y2', innerH).attr('stroke', '#9ca3af').attr('stroke-dasharray', '3,3');
    const fMin = focus.append('circle').attr('r', 4).attr('fill', '#3b82f6').attr('stroke', '#fff');
    const fMax = focus.append('circle').attr('r', 4).attr('fill', '#ef4444').attr('stroke', '#fff');

    const tip = g
      .append('foreignObject')
      .attr('class', 'tooltip')
      .attr('width', 160)
      .attr('height', 80)
      .style('display', 'none');
    const tipDiv = tip
      .append('xhtml:div')
      .style('background', 'rgba(17,24,39,0.9)')
      .style('color', '#fff')
      .style('padding', '8px 10px')
      .style('border-radius', '8px')
      .style('font', '12px system-ui')
      .html('');

    const bisect = d3.bisector((d: any) => d.date).center;
    const overlay = g
      .append('rect')
      .attr('fill', 'transparent')
      .attr('pointer-events', 'all')
      .attr('width', innerW)
      .attr('height', innerH)
      .on('mouseenter', () => {
        focus.style('display', null);
        tip.style('display', null);
      })
      .on('mouseleave', () => {
        focus.style('display', 'none');
        tip.style('display', 'none');
      })
      .on('mousemove', (event: MouseEvent) => {
        const [mx] = d3.pointer(event);
        const date = x.invert(mx);
        const idx = Math.max(0, Math.min(data.length - 1, bisect(data, date)));
        const d = data[idx];
        const cx = x(d.date);
        const cyMin = y(d.tmin);
        const cyMax = y(d.tmax);
        focus.select('.focus-x').attr('transform', `translate(${cx},0)`);
        fMin.attr('cx', cx).attr('cy', cyMin);
        fMax.attr('cx', cx).attr('cy', cyMax);

        const boxX = Math.min(innerW - 160, Math.max(0, cx + 8));
        const boxY = Math.min(innerH - 80, Math.max(0, Math.min(cyMin, cyMax) - 10));
        tip.attr('x', boxX).attr('y', boxY);
        tipDiv.html(
          `<div style="opacity:.8">${d3.timeFormat('%a, %b %d')(d.date)}</div>
           <div style="margin-top:4px"><span style="color:#ef4444">●</span> Max: <b>${Math.round(d.tmax)}°C</b></div>
           <div><span style="color:#3b82f6">●</span> Min: <b>${Math.round(d.tmin)}°C</b></div>`
        );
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
