import { GraphQLScalarType } from 'graphql';
import { GraphQLJSON } from 'graphql-scalars';

export const DateTimeScalar = new GraphQLScalarType({
  name: 'DateTime',
  description: 'DateTime custom scalar type',
  serialize: (value: any) => {
    if (value instanceof Date) {
      return value.toISOString();
    }
    return value;
  },
  parseValue: (value: any) => {
    return new Date(value);
  },
  parseLiteral: (ast: any) => {
    if (ast.kind === 10) {
      return new Date(ast.value);
    }
    return null;
  },
});

export const JSONScalar = GraphQLJSON;
