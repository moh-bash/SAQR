import * as echarts from 'echarts';
import type {EChartsOption} from 'echarts';
import {useEffect, useRef} from 'react';
import {useTheme} from '@/hooks/useTheme';
import {createBaseChartOption} from '@/lib/charts/echarts-theme';
import {cn} from '@/lib/utils/cn';

interface EChartsContainerProps {
  option: EChartsOption;
  className?: string;
  heightClassName?: string;
  ariaLabel: string;
}

/**
 * Responsive Apache ECharts wrapper prepared for future analytics modules.
 * Automatically synchronizes theme tokens and resizes via ResizeObserver.
 */
export function EChartsContainer({
  option,
  className,
  heightClassName = 'h-[280px]',
  ariaLabel,
}: EChartsContainerProps) {
  const {isDark} = useTheme();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const instanceRef = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const chart = echarts.init(el, undefined, {renderer: 'canvas'});
    instanceRef.current = chart;

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => chart.resize())
        : null;
    observer?.observe(el);

    return () => {
      observer?.disconnect();
      chart.dispose();
      instanceRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!instanceRef.current) return;
    const base = createBaseChartOption(isDark);
    instanceRef.current.setOption(
      {
        ...base,
        ...option,
      },
      {notMerge: true},
    );
  }, [isDark, option]);

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={ariaLabel}
      className={cn('w-full', heightClassName, className)}
    />
  );
}
