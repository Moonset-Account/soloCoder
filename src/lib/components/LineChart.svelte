<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { Chart, registerables } from 'chart.js';

  Chart.register(...registerables);

  export let data: { labels: string[]; datasets: { label: string; data: number[]; color?: string }[] };
  export let title = '';
  export let yAxisLabel = '';
  export let height = 300;

  let chartCanvas: HTMLCanvasElement;
  let chart: Chart | null = null;

  function createChart() {
    if (chart) {
      chart.destroy();
    }

    const colors = [
      'rgba(14, 165, 233, 1)',
      'rgba(249, 115, 22, 1)',
      'rgba(34, 197, 94, 1)',
      'rgba(168, 85, 247, 1)',
      'rgba(234, 179, 8, 1)'
    ];

    const datasets = data.datasets.map((ds, index) => ({
      label: ds.label,
      data: ds.data,
      borderColor: ds.color || colors[index % colors.length],
      backgroundColor: (ds.color || colors[index % colors.length]).replace('1)', '0.1)'),
      tension: 0.3,
      fill: false,
      pointRadius: 4,
      pointHoverRadius: 6
    }));

    chart = new Chart(chartCanvas, {
      type: 'line',
      data: {
        labels: data.labels,
        datasets
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          intersect: false,
          mode: 'index'
        },
        plugins: {
          legend: {
            position: 'top'
          },
          title: title
            ? {
                display: true,
                text: title,
                font: { size: 14 }
              }
            : { display: false }
        },
        scales: {
          x: {
            display: true,
            title: { display: false }
          },
          y: {
            display: true,
            title: yAxisLabel
              ? { display: true, text: yAxisLabel }
              : { display: false }
          }
        }
      }
    });
  }

  $: if (chartCanvas) {
    createChart();
  }

  onMount(() => {
    createChart();
  });

  onDestroy(() => {
    if (chart) {
      chart.destroy();
    }
  });
</script>

<div style="height: {height}px;">
  <canvas bind:this={chartCanvas}></canvas>
</div>
