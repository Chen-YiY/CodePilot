import { describe, it, expect, vi, afterEach } from 'vitest';
import { formatRelativeTime } from './formatRelativeTime';

describe('formatRelativeTime', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('返回"刚刚"当时间差小于60秒', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-05-13T12:00:00Z'));
    expect(formatRelativeTime('2026-05-13T11:59:30Z')).toBe('刚刚');
  });

  it('返回分钟数当时间差小于60分钟', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-05-13T12:00:00Z'));
    expect(formatRelativeTime('2026-05-13T11:55:00Z')).toBe('5 分钟前');
  });

  it('返回小时数当时间差小于24小时', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-05-13T12:00:00Z'));
    expect(formatRelativeTime('2026-05-13T09:00:00Z')).toBe('3 小时前');
  });

  it('返回天数当时间差小于30天', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-05-13T12:00:00Z'));
    expect(formatRelativeTime('2026-05-10T12:00:00Z')).toBe('3 天前');
  });

  it('返回日期当时间差大于30天', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-05-13T12:00:00Z'));
    const result = formatRelativeTime('2026-03-01T12:00:00Z');
    expect(result).toMatch(/2026/);
  });
});
