import * as Y from 'yjs';

const INITIAL_JSON_VALUE: InitialJsonType = {
  id: 1,
  name: 'first name',
  description: 'some text',
  is_active: true,
  responses: [
    {
      id: 1,
      name: 'text',
      variant: 'TEXT',
      position: {
        x: 0,
        y: 0
      }
    }
  ]
};

export const FIRST_CLIENT_Y_DOC = new Y.Doc();
export const FIRST_CLIENT_Y_MAP = FIRST_CLIENT_Y_DOC.getMap();

export const SECOND_CLIENT_Y_DOC = new Y.Doc();
export const SECOND_CLIENT_Y_MAP = SECOND_CLIENT_Y_DOC.getMap();

Object.entries(INITIAL_JSON_VALUE).forEach(([key, value]) => {
  if (typeof value === 'string') {
    FIRST_CLIENT_Y_DOC.getText(key).insert(0, value);
    SECOND_CLIENT_Y_DOC.getText(key).insert(0, value);

    return;
  }

  FIRST_CLIENT_Y_MAP.set(key, value);
  SECOND_CLIENT_Y_MAP.set(key, value);
});
