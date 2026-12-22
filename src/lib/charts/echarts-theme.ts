import type {EChartsOption} from 'echarts';

export interface ChartThemeTokens {
  textColor: string;
  mutedTextColor: string;
  axisLineColor: string;
  splitLineColor: string;
  backgroundColor: string;
  tooltipBackground: string;
  tooltipBorder: string;
  accentBlue: string;
  accentCyan: string;
}

export function getEChartsThemeTokens(isDark: boolean): ChartThemeTokens {
  if (isDark) {
    return {
      textColor: '#e6eaf0',
      mutedTextColor: '#8f9bb0',
      axisLineColor: '#2a3342',
      splitLineColor: '#1e2430',
      backgroundColor: 'transparent',
      tooltipBackground: '#141820',
      tooltipBorder: '#232a36',
      accentBlue: '#3b82f6',
      accentCyan: '#22d3ee',
    };
  }

  return {
    textColor: '#111827',
    mutedTextColor: '#526072',
    axisLineColor: '#cbd5e1',
    splitLineColor: '#e2e8f0',
    backgroundColor: 'transparent',
    tooltipBackground: '#ffffff',
    tooltipBorder: '#d5dde7',
    accentBlue: '#2563eb',
    accentCyan: '#0891b2',
  };
}

export function createBaseChartOption(isDark: boolean): Partial<EChartsOption> {
  const tokens = getEChartsThemeTokens(isDark);
  return {
    backgroundColor: tokens.backgroundColor,
    textStyle: {
      fontFamily: '"Public Sans", ui-sans-serif, system-ui, sans-serif',
      color: tokens.textColor,
    },
    tooltip: {
      backgroundColor: tokens.tooltipBackground,
      borderColor: tokens.tooltipBorder,
      borderWidth: 1,
      textStyle: {
        color: tokens.textColor,
        fontSize: 12,
        fontFamily: '"IBM Plex Mono", ui-monospace, monospace',
      },
    },
    grid: {
      left: 48,
      right: 20,
      top: 24,
      bottom: 36,
      containLabel: false,
    },
  };
}
