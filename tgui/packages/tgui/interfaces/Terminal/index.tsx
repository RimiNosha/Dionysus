/**
 * @file
 * @copyright 2022-2023
 * @author Original skeletonman0 (https://github.com/skeletonman0/)
 * @author Changes garash2k (https://github.com/garash2l)
 * @license MIT
 */

import { Dispatch, SetStateAction } from 'react';

import { useBackend } from '../../backend';
import { Icon, Knob, Stack } from '../../components';
import { Window } from '../../layouts';
import { PeripheralsSection } from './PeripheralsSection';
import { TerminalOutputSection } from './TerminalSection';
import type { TerminalData } from './types';

export const Terminal = (props) => {
  const { act, data } = useBackend<TerminalData>();
  const {
    bgColor,
    fontColor,
    inputMode,
    inputValue,
    peripherals,
    terminalContent,
    windowName,
    brightness,
    contrast,
  } = data;

  return (
    <Window theme="ibm" title={windowName} width={760} height={655}>
      <Window.Content fontFamily="Consolas">
        <Stack vertical fill>
          <Stack.Item grow>
            <Stack>
              <Stack.Item>
                <TerminalOutputSection
                  bgColor={bgColor}
                  fontColor={fontColor}
                  inputMode={inputMode}
                  inputValue={inputValue}
                  terminalContent={terminalContent}
                  brightness={brightness}
                  contrast={contrast}
                />
              </Stack.Item>
              <Stack.Item>
                <Stack vertical>
                  <PowerButtons />
                  <Stack.Item>
                    <TerminalDials
                      brightness={brightness}
                      setBrightness={(value) =>
                        act('brightness', { value: value })
                      }
                      contrast={contrast}
                      setContrast={(value) => act('contrast', { value: value })}
                    />
                  </Stack.Item>
                </Stack>
              </Stack.Item>
            </Stack>
          </Stack.Item>
          <Stack.Item>
            <PeripheralsSection peripherals={peripherals} />
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};

const TerminalDials = (props: {
  brightness: number;
  contrast: number;
  setBrightness: Dispatch<SetStateAction<number>>;
  setContrast: Dispatch<SetStateAction<number>>;
}) => {
  return (
    <>
      <Icon name="adjust" />
      <Knob
        size={1.25}
        color={'black'}
        value={props.contrast}
        unit="%"
        minValue={0}
        maxValue={115} // Things stop looking natural above 115
        step={5}
        stepPixelSize={10}
        onDrag={(_, value) => {
          props.setContrast(value);
        }}
      />
      <Icon name="sun" />
      <Knob
        size={1.25}
        color={'black'}
        value={props.brightness}
        unit="%"
        minValue={0}
        maxValue={200}
        step={5}
        stepPixelSize={10}
        onDrag={(_, value) => {
          props.setBrightness(value);
        }}
      />
    </>
  );
};

const PowerButtons = (props) => {
  const { act } = useBackend();
  return (
    <>
      <div className="pwr-button" onClick={() => act('power')}>
        <div className="pwr-button-outer">
          <div className="pwr-button-inner">
            <Icon name="power-off" size="3" />
          </div>
        </div>
      </div>
      <div
        className="pwr-button"
        style={{
          width: '20px',
          height: '20px',
          marginLeft: 'auto',
          marginTop: '5px',
        }}
      >
        <div className="pwr-button-outer">
          <div className="pwr-button-inner" />
        </div>
      </div>
    </>
  );
};
