/**
 * @file
 * @copyright 2026
 * @author Rimi Nosha (https://github.com/riminosha)
 * @license MIT
 */

// Be aware that TGUI-dev causes this to have a weird typing delay where data
// transfer from byond and new keystrokes are the only things that update the current keystroke.
// I wasted almost 4 hours on that before I did a run without dev and realised the cause.
// Don't be like me.

import '@xterm/xterm/css/xterm.css';

import { ImageAddon } from '@xterm/addon-image';
import { Terminal } from '@xterm/xterm';
import { useEffect, useRef } from 'react';

import { useBackend } from '../../backend';
import { Box } from '../../components';
import { InputMode, type TerminalData } from './types';

const FONT_FAMILY = "'IBM VGA 9x16', Consolas, monospace";
const FONT_SIZE = 16;
const MAX_LINE_LENGTH = 4096;

type TerminalOutputSectionProps = Pick<
  TerminalData,
  'bgColor' | 'fontColor' | 'terminalContent' | 'inputMode' | 'inputValue'
> & {
  brightness: number;
  contrast: number;
};

export const TerminalOutputSection = (props: TerminalOutputSectionProps) => {
  const { act } = useBackend();
  const { bgColor, fontColor, inputMode, inputValue, brightness, contrast } =
    props;
  /* Whoops, lummox' JSON encoder is shoddy! We're being sent invalid UTF-16
    and need to go back and fix it before passing it into the ANSI decoder. */
  const terminalContent = props.terminalContent.replaceAll('\udc1b', '\u001b');

  const containerRef = useRef<HTMLDivElement>(null);
  const termRef = useRef<Terminal | null>(null);
  // Server content we've already fed into xterm. Saves re-parsing output that already exists.
  // Local echo lives on top of this and is not tracked here.
  const seenContentRef = useRef('');
  // Local line editor state, only used in "line" input mode.
  const lineBufferRef = useRef('');
  // Set when ↑/↓ fires a history act, so we only rewrite the line when the
  // server actually hands us an entry back.
  const historyPendingRef = useRef(false);
  const inputModeRef = useRef(inputMode);
  inputModeRef.current = inputMode;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const term = new Terminal({
      convertEol: true,
      fontFamily: FONT_FAMILY,
      fontSize: FONT_SIZE,
      theme: {
        background: bgColor,
        cursor: fontColor,
        foreground: fontColor,
      },
    });

    const appendToLine = (text: string) => {
      const room = MAX_LINE_LENGTH - lineBufferRef.current.length;
      if (room <= 0) {
        return;
      }
      const toAdd = text.slice(0, room);
      lineBufferRef.current += toAdd;
      term.write(toAdd);
    };

    const submitLine = () => {
      const line = lineBufferRef.current;
      lineBufferRef.current = '';
      seenContentRef.current += line;
      if (line.length > 0) {
        act('text', { value: line });
      }
    };

    // Only fires in line mode.
    const requestHistory = (direction: 'prev' | 'next') => {
      if (inputMode === InputMode.DIRECT) {
        return;
      }
      historyPendingRef.current = true;
      act('history', { direction });
    };

    term.attachCustomKeyEventHandler((event) => {
      if (event.type !== 'keydown') {
        return false;
      }
      const key = event.key;
      // Raw mode: forward directly to server
      if (inputModeRef.current === InputMode.DIRECT) {
        act('text', { value: key });
        return false;
      }

      const printable = key.length === 1;

      // Line mode: buffer + local echo.
      switch (key) {
        case 'Enter':
          submitLine();
          break;
        case 'Backspace':
          if (lineBufferRef.current.length > 0) {
            term.write('\b \b');
            lineBufferRef.current = lineBufferRef.current.slice(0, -1);
          }
          break;
        case 'ArrowUp':
          requestHistory('prev');
          break;
        case 'ArrowDown':
          requestHistory('next');
          break;
        case 'Tab': // RIMI TODO: Make this try to autocomplete commands. This surely won't be a mistake to try to do ;)
          break;
        default:
          if (printable) {
            appendToLine(key);
          }
      }

      return false;
    });

    term.loadAddon(new ImageAddon());
    term.resize(72, 24);
    term.open(container);
    term.focus();
    termRef.current = term;
    seenContentRef.current = '';
    lineBufferRef.current = '';

    return () => {
      term.dispose();
      termRef.current = null;
    };
  }, []);

  useEffect(() => {
    termRef.current!!.element!!.style.filter = `brightness(${brightness}%) contrast(${contrast}%)`;
  }, [brightness, contrast]);

  useEffect(() => {
    const term = termRef.current;
    if (!term) {
      return;
    }

    // Hides/shows cursor
    if (inputModeRef.current === InputMode.DIRECT) {
      term.write('\x1b[?25l');
    } else {
      term.write('\x1b[?25h');
    }
  }, [inputModeRef.current]);

  // Recolor when the machine's screen colors change.
  useEffect(() => {
    const term = termRef.current;
    if (term) {
      term.options.theme = {
        background: bgColor,
        cursor: fontColor,
        foreground: fontColor,
      };
    }
  }, [bgColor, fontColor]);

  // Apply a history entry handed back by the server after an ↑/↓ request.
  useEffect(() => {
    const term = termRef.current;
    if (!term || !historyPendingRef.current || inputMode !== InputMode.LINE) {
      return;
    }
    historyPendingRef.current = false;
    if (lineBufferRef.current.length > 0) {
      return;
    }
    lineBufferRef.current = inputValue;
    term.write('\r\x1b[K');
    term.write(inputValue);
  }, [inputValue, lineBufferRef.current]);

  // Feed the backend buffer into xterm, appending only the new tail when
  // possible (same revision prefix), otherwise a full reset + rewrite.
  useEffect(() => {
    const term = termRef.current;
    if (
      !term ||
      terminalContent === seenContentRef.current ||
      inputMode !== InputMode.LINE
    ) {
      return;
    }

    const previous = seenContentRef.current;
    if (previous && terminalContent.startsWith(previous)) {
      const tail = terminalContent.slice(previous.length);
      // If the user is mid-edit when output lands, push the output onto its
      // own line and re-echo the in-progress line below it.
      if (inputModeRef.current === InputMode.LINE && lineBufferRef.current) {
        term.write('\r\n');
        term.write(tail);
        term.write(lineBufferRef.current);
      } else {
        term.write(tail);
      }
    } else {
      term.reset();
      lineBufferRef.current = '';
      term.write(terminalContent);
    }

    seenContentRef.current = terminalContent;
  }, [terminalContent, lineBufferRef.current]);

  return (
    <Box backgroundColor={bgColor}>
      <div
        className="crt-screen"
        ref={containerRef}
        style={{ height: '100%', width: '100%', overflow: 'hidden' }}
      />
    </Box>
  );
};
