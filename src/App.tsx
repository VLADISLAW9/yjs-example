import { Button, Center, Flex, JsonInput, Stack, Text } from '@mantine/core';
import { useState } from 'react';
import {
  FIRST_CLIENT_Y_DOC,
  FIRST_CLIENT_Y_MAP,
  getFirstClientValue,
  getSecondClientValue,
  SECOND_CLIENT_Y_DOC,
  SECOND_CLIENT_Y_MAP
} from './yjs';

import * as Y from 'yjs';

export const App = () => {
  const [firstValue, setFirstValue] = useState(() => getFirstClientValue());
  const [secondValue, setSecondValue] = useState(() => getSecondClientValue());

  const onFirstValueChange = (value: string) => {
    const jsonValue = JSON.parse(value);

    Object.entries(jsonValue).forEach(([key, value]) => {
      if (typeof value === 'string') {
        const text = FIRST_CLIENT_Y_DOC.getText(key);

        text.delete(0, text.length);
        text.insert(0, value);

        return;
      }

      FIRST_CLIENT_Y_MAP.set(key, value);
    });

    setFirstValue(jsonValue);
  };

  const onSecondValueChange = (value: string) => {
    const jsonValue = JSON.parse(value);

    Object.entries(jsonValue).forEach(([key, value]) => {
      if (typeof value === 'string') {
        const text = SECOND_CLIENT_Y_DOC.getText(key);

        text.delete(0, text.length);
        text.insert(0, value);

        return;
      }

      SECOND_CLIENT_Y_MAP.set(key, value);
    });

    setSecondValue(jsonValue);
  };

  const onMergeChanges = () => {
    const stateVector1 = Y.encodeStateVector(FIRST_CLIENT_Y_DOC);
    const stateVector2 = Y.encodeStateVector(SECOND_CLIENT_Y_DOC);

    const diff1 = Y.encodeStateAsUpdate(FIRST_CLIENT_Y_DOC, stateVector2);
    const diff2 = Y.encodeStateAsUpdate(SECOND_CLIENT_Y_DOC, stateVector1);

    Y.applyUpdate(FIRST_CLIENT_Y_DOC, diff2);
    Y.applyUpdate(SECOND_CLIENT_Y_DOC, diff1);

    setFirstValue(getFirstClientValue());
    setSecondValue(getSecondClientValue());
  };

  return (
    <Stack px={300} py={200} w='100%'>
      <Center>
        <Text fw={700} fz={40}>
          Y-JS Example
        </Text>
      </Center>

      <Flex justify='space-between' w='100%'>
        <Stack>
          <Text fw={600}>First client</Text>
          <JsonInput
            autosize
            formatOnBlur
            minRows={4}
            value={JSON.stringify(firstValue)}
            w={550}
            onChange={onFirstValueChange}
          />
        </Stack>

        <Stack>
          <Text fw={600}>Second client</Text>
          <JsonInput
            autosize
            formatOnBlur
            minRows={4}
            value={JSON.stringify(secondValue)}
            w={550}
            onChange={onSecondValueChange}
          />
        </Stack>
      </Flex>

      <Button onClick={onMergeChanges}>Merge</Button>
    </Stack>
  );
};
