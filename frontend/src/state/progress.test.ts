import { addXP, currentStreak, day, defaultProgress, merge, normalizeProgress } from './progress';

const at = (iso: string) => new Date(`${iso}T12:00:00`);

describe('merge and normalizeProgress', () => {
  it('fills settings added in later versions without losing saved ones', () => {
    const p = normalizeProgress({ xp: 50, settings: { newPerDay: 20 } });
    expect(p.xp).toBe(50);
    expect(p.settings.newPerDay).toBe(20);
    expect(p.settings.dailyGoal).toBe(60);
    expect(p.settings.hangulMode).toBe(true);
  });

  it('replaces arrays instead of merging them', () => {
    const out = merge({ list: [1, 2, 3] }, { list: [9] });
    expect(out.list).toEqual([9]);
  });

  it('drops the API key and model from backups of the original app', () => {
    const p = normalizeProgress({ settings: { apiKey: 'sk-ant-secret', model: 'x' } });
    expect(p.settings).not.toHaveProperty('apiKey');
    expect(p.settings).not.toHaveProperty('model');
  });

  it('treats junk as an empty document', () => {
    expect(normalizeProgress('nonsense')).toEqual(defaultProgress());
    expect(normalizeProgress(null)).toEqual(defaultProgress());
  });
});

describe('XP and streak', () => {
  it('awards XP to today and the total', () => {
    const p = defaultProgress();
    addXP(p, 5, at('2026-12-12'));
    addXP(p, 3, at('2026-12-12'));
    expect(p.xp).toBe(8);
    expect(day(p, '2026-12-12').xp).toBe(8);
    expect(p.streak.count).toBe(1);
  });

  it('grows the streak on consecutive days and restarts it after a gap', () => {
    const p = defaultProgress();
    addXP(p, 1, at('2026-12-10'));
    addXP(p, 1, at('2026-12-11'));
    addXP(p, 1, at('2026-12-12'));
    expect(p.streak).toMatchObject({ count: 3, best: 3 });
    addXP(p, 1, at('2026-12-15'));
    expect(p.streak).toMatchObject({ count: 1, best: 3 });
  });

  it('shows the streak only while it is still alive', () => {
    const p = defaultProgress();
    addXP(p, 1, at('2026-12-10'));
    expect(currentStreak(p, at('2026-12-11'))).toBe(1); // studied yesterday: still alive today
    expect(currentStreak(p, at('2026-12-12'))).toBe(0);
  });
});
