export const int = { type: 'integer', minimum: 1, maximum: 2147483647 };
export const str = { type: 'string', minLength: 1, maxLength: 200 };
export const params = { type: 'object', properties: { id: int, disciplineId: int } };
export const obj = (properties: object) => ({
  type: 'object',
  additionalProperties: false,
  required: Object.keys(properties),
  properties,
});
