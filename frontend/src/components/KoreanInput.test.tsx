import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { store } from '../state/store';
import { KoreanInput } from './KoreanInput';
import { ToastProvider } from './Toasts';

/** A controlled wrapper, as screens use it. */
function Harness({ onEnter }: { onEnter?: (v: string) => void }) {
  const [v, setV] = useState('');
  return (
    <ToastProvider>
      <KoreanInput value={v} onChange={setV} onEnter={onEnter} placeholder="Type here" send="Send" />
    </ToastProvider>
  );
}

beforeEach(() => store.reset());

describe('KoreanInput', () => {
  it('turns Latin keys into composed Hangul in Hangul mode', async () => {
    render(<Harness />);
    const input = screen.getByPlaceholderText('Type here');
    await userEvent.type(input, 'gksrnr');
    expect(input).toHaveValue('한국');
  });

  it('uses Shift for tense consonants', async () => {
    render(<Harness />);
    const input = screen.getByPlaceholderText('Type here');
    await userEvent.type(input, 'Tkfkd');
    expect(input).toHaveValue('싸랑');
  });

  it('backspace removes one jamo at a time', async () => {
    render(<Harness />);
    const input = screen.getByPlaceholderText('Type here');
    await userEvent.type(input, 'gks{Backspace}');
    expect(input).toHaveValue('하');
  });

  it('types plain Latin letters when Hangul mode is off', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByRole('button', { name: '한' }));
    expect(store.progress.settings.hangulMode).toBe(false);
    const input = screen.getByPlaceholderText('Type here');
    await userEvent.type(input, 'abc');
    expect(input).toHaveValue('abc');
  });

  it('calls onEnter with the text from Enter or the send button', async () => {
    const onEnter = vi.fn();
    render(<Harness onEnter={onEnter} />);
    const input = screen.getByPlaceholderText('Type here');
    await userEvent.type(input, 'dkssud{Enter}');
    expect(onEnter).toHaveBeenLastCalledWith('안녕');
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(onEnter).toHaveBeenCalledTimes(2);
  });

  it('the on-screen keyboard types jamo', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByTitle('On-screen Korean keyboard'));
    await userEvent.click(screen.getByRole('button', { name: 'ㄱ r' }));
    await userEvent.click(screen.getByRole('button', { name: 'ㅏ k' }));
    expect(screen.getByPlaceholderText('Type here')).toHaveValue('가');
  });
});
