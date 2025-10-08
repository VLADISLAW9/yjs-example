import {
  FIRST_CLIENT_Y_DOC,
  FIRST_CLIENT_Y_MAP,
  SECOND_CLIENT_Y_DOC,
  SECOND_CLIENT_Y_MAP
} from './constants';

export const getFirstClientValue = () => ({
  description: FIRST_CLIENT_Y_DOC.getText('description').toString(),
  id: FIRST_CLIENT_Y_MAP.get('id') as number,
  is_active: FIRST_CLIENT_Y_MAP.get('is_active') as boolean,
  name: FIRST_CLIENT_Y_DOC.getText('name').toString(),
  responses: FIRST_CLIENT_Y_MAP.get('responses') as Response[]
});

export const getSecondClientValue = () => ({
  description: SECOND_CLIENT_Y_DOC.getText('description').toString(),
  id: SECOND_CLIENT_Y_MAP.get('id') as number,
  is_active: SECOND_CLIENT_Y_MAP.get('is_active') as boolean,
  name: SECOND_CLIENT_Y_DOC.getText('name').toString(),
  responses: SECOND_CLIENT_Y_MAP.get('responses') as Response[]
});
