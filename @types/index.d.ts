interface ResponseData {
  id: number;
  name: string;
  variant: 'TEXT';
  position: {
    x: number;
    y: number;
  };
}

interface InitialJsonType {
  description: string;
  id: number;
  is_active: boolean;
  name: string;
  responses: ResponseData[];
}
