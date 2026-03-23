import type { EChartsCoreOption } from 'echarts/core'
import type { StatsResponse } from '../data/types'

const axisStyle = {
  axisLine: { lineStyle: { color: 'rgba(167, 211, 235, 0.25)' } },
  axisLabel: { color: 'rgba(213, 235, 248, 0.6)' },
  splitLine: { lineStyle: { color: 'rgba(167, 211, 235, 0.08)' } },
}

export function createChartOptions(stats: StatsResponse): {
  deviceStatus: EChartsCoreOption
  airQualityTrend: EChartsCoreOption
  gatewayConnectivity: EChartsCoreOption
  districtSummary: EChartsCoreOption
  sensorHealthTrend: EChartsCoreOption
} {
  return {
    deviceStatus: {
      tooltip: { trigger: 'item' },
      series: [
        {
          type: 'pie',
          radius: ['55%', '78%'],
          label: { color: '#d8efff' },
          itemStyle: {
            borderColor: '#07131d',
            borderWidth: 3,
          },
          data: stats.charts.deviceStatus.map((item) => ({
            ...item,
            itemStyle: {
              color:
                item.name === 'Online'
                  ? '#46ddff'
                  : item.name === 'Warning'
                    ? '#ffc34d'
                    : '#ff546f',
            },
          })),
        },
      ],
    },
    airQualityTrend: {
      tooltip: { trigger: 'axis' },
      grid: { top: 10, right: 10, bottom: 24, left: 36 },
      xAxis: {
        type: 'category',
        data: ['00', '04', '08', '12', '16', '20', '24'],
        ...axisStyle,
      },
      yAxis: {
        type: 'value',
        ...axisStyle,
      },
      series: [
        {
          type: 'line',
          smooth: true,
          symbol: 'circle',
          symbolSize: 7,
          itemStyle: { color: '#4bddff' },
          lineStyle: { color: '#4bddff', width: 3 },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(75, 221, 255, 0.4)' },
                { offset: 1, color: 'rgba(75, 221, 255, 0.02)' },
              ],
            },
          },
          data: stats.charts.airQualityTrend,
        },
      ],
    },
    gatewayConnectivity: {
      tooltip: { trigger: 'axis' },
      grid: { top: 10, right: 10, bottom: 24, left: 36 },
      xAxis: {
        type: 'category',
        data: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
        ...axisStyle,
      },
      yAxis: {
        type: 'value',
        min: 90,
        max: 100,
        ...axisStyle,
      },
      series: [
        {
          name: 'Gateway',
          type: 'line',
          smooth: true,
          symbolSize: 6,
          itemStyle: { color: '#6cf8bc' },
          lineStyle: { color: '#6cf8bc', width: 2.5 },
          data: stats.charts.gatewayConnectivity,
        },
        {
          name: 'Sensor Health',
          type: 'line',
          smooth: true,
          symbolSize: 5,
          itemStyle: { color: '#65b0ff' },
          lineStyle: { color: '#65b0ff', width: 2, type: 'dashed' },
          data: stats.charts.sensorHealthTrend,
        },
      ],
    },
    districtSummary: {
      tooltip: { trigger: 'axis' },
      grid: { top: 10, right: 10, bottom: 24, left: 70 },
      xAxis: {
        type: 'value',
        min: 0,
        max: 100,
        ...axisStyle,
      },
      yAxis: {
        type: 'category',
        data: stats.charts.districtSummary.map((item) => item.name),
        axisLine: axisStyle.axisLine,
        axisLabel: { color: 'rgba(213, 235, 248, 0.68)' },
      },
      series: [
        {
          type: 'bar',
          barWidth: 12,
          itemStyle: {
            borderRadius: [0, 8, 8, 0],
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 1,
              y2: 0,
              colorStops: [
                { offset: 0, color: '#3f7dff' },
                { offset: 1, color: '#46ddff' },
              ],
            },
          },
          data: stats.charts.districtSummary.map((item) => item.value),
        },
      ],
    },
    sensorHealthTrend: {
      tooltip: { trigger: 'axis' },
      grid: { top: 10, right: 10, bottom: 24, left: 36 },
      xAxis: {
        type: 'category',
        data: ['T-6', 'T-5', 'T-4', 'T-3', 'T-2', 'T-1', 'Now'],
        ...axisStyle,
      },
      yAxis: {
        type: 'value',
        min: 88,
        max: 100,
        ...axisStyle,
      },
      series: [
        {
          type: 'line',
          smooth: true,
          symbolSize: 6,
          itemStyle: { color: '#64f4bf' },
          lineStyle: { color: '#64f4bf', width: 2.6 },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(100, 244, 191, 0.36)' },
                { offset: 1, color: 'rgba(100, 244, 191, 0.03)' },
              ],
            },
          },
          data: stats.charts.sensorHealthTrend,
        },
      ],
    },
  }
}
