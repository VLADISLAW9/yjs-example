import { Center, Flex, JsonInput, Stack, Text } from '@mantine/core';
import { useEffect, useState } from 'react';
import * as Y from 'yjs';

const INITIAL_JSON_VALUE = {
  id: 1,
  name: 'first name',
  description: 'some text',
  is_active: true,
  responses: [
    {
      id: 1,
      name: 'text',
      type: 'TEXT',
      position: {
        x: 0,
        y: 0
      }
    }
  ]
};

const DOCUMENT_KEY = 'DOCUMENT';

const FIRST_CLIENT_Y_DOC = new Y.Doc();
const FIRST_CLIENT_Y_MAP = FIRST_CLIENT_Y_DOC.getMap();

const SECOND_CLIENT_Y_DOC = new Y.Doc();
const SECOND_CLIENT_Y_MAP = SECOND_CLIENT_Y_DOC.getMap();

FIRST_CLIENT_Y_MAP.set(DOCUMENT_KEY, INITIAL_JSON_VALUE);
SECOND_CLIENT_Y_MAP.set(DOCUMENT_KEY, INITIAL_JSON_VALUE);

export const App = () => {
  const [firstValue, setFirstValue] = useState(FIRST_CLIENT_Y_MAP.get(DOCUMENT_KEY));
  const [secondValue, setSecondValue] = useState(SECOND_CLIENT_Y_MAP.get(DOCUMENT_KEY));

  const onFirstValueChange = (value: string) => {
    const jsonValue = JSON.parse(value);

    FIRST_CLIENT_Y_MAP.set(DOCUMENT_KEY, jsonValue);

    const updatedMap = FIRST_CLIENT_Y_MAP.get(DOCUMENT_KEY);
    const update = Y.encodeStateAsUpdate(FIRST_CLIENT_Y_DOC);

    Y.applyUpdate(SECOND_CLIENT_Y_DOC, update);
    setFirstValue(updatedMap);
  };

  const onSecondValueChange = (value: string) => {
    const jsonValue = JSON.parse(value);

    SECOND_CLIENT_Y_MAP.set(DOCUMENT_KEY, jsonValue);

    const updatedMap = SECOND_CLIENT_Y_MAP.get(DOCUMENT_KEY);
    const update = Y.encodeStateAsUpdate(SECOND_CLIENT_Y_DOC);

    Y.applyUpdate(FIRST_CLIENT_Y_DOC, update);

    setSecondValue(updatedMap);
  };

  // Имитация того, как у двух клиетов бы работали мерджи данных при изменения локального JSON

  useEffect(() => {
    setFirstValue(SECOND_CLIENT_Y_MAP.toJSON().DOCUMENT);
  }, [JSON.stringify(SECOND_CLIENT_Y_MAP.toJSON().DOCUMENT)]);

  useEffect(() => {
    setSecondValue(FIRST_CLIENT_Y_MAP.toJSON().DOCUMENT);
  }, [JSON.stringify(FIRST_CLIENT_Y_MAP.toJSON().DOCUMENT)]);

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
    </Stack>
  );
};
