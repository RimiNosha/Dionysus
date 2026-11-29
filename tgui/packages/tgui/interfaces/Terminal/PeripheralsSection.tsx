/**
 * @file
 * @copyright 2023
 * @author Garash2k (https://github.com/garash2k)
 * @license ISC
 */

import { useCallback } from 'react';

import { useBackend } from '../../backend';
import { Section } from '../../components';
import { IdSlot } from './peripherals/IdSlot';
import type { PeripheralData, TerminalData } from './types';

interface PeripheralsSectionProps {
  peripherals: PeripheralData[];
}

export const PeripheralsSection = (props: PeripheralsSectionProps) => {
  const { act } = useBackend<TerminalData>();
  const { peripherals } = props;

  const handlePeripheralClick = useCallback(
    (peripheral: PeripheralData) =>
      act('buttonPressed', { kind: peripheral.kind }),
    [act],
  );

  const card = peripherals[0]!!;

  return (
    <Section fitted>
      <IdSlot disabled={card.disabled} />
    </Section>
  );
};
