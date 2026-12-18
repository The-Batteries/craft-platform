import type { DomainOperator } from '@craft/contract';
import type { CraftEnv } from './craftEnv';

const ALLOWED_OPERATORS = new Set<DomainOperator>([
  '=',
  '!=',
  '>',
  '>=',
  '<',
  '<=',
  'in',
  'not in',
  'like',
  'ilike',
  'child_of',
]);

const FORBIDDEN_FIELDS = new Set(['__proto__', 'constructor', 'prototype']);

type AstNode =
  | { kind: 'and'; left: AstNode; right: AstNode }
  | { kind: 'or'; left: AstNode; right: AstNode }
  | { kind: 'not'; inner: AstNode }
  | { kind: 'leaf'; field: string; op: DomainOperator; value: unknown };

function isLeaf(node: unknown): node is [string, DomainOperator, unknown] {
  return (
    Array.isArray(node) &&
    node.length === 3 &&
    typeof node[0] === 'string' &&
    typeof node[1] === 'string'
  );
}

/**
 * Validates and parses Odoo Polish-notation domains (`&`, `|`, `!`, `[field, op, value]`).
 * Sequential top-level terms without explicit combinators are implicitly AND-joined.
 */
export function parseDomainAst(
  rawDomain: unknown[],
  allowedFields?: Set<string>,
): AstNode | null {
  if (!Array.isArray(rawDomain) || rawDomain.length === 0) {
    return null;
  }

  let cursor = 0;

  const parseOne = (): AstNode => {
    if (cursor >= rawDomain.length) {
      throw new Error('Malformed domain: unexpected end of domain expression.');
    }
    const token = rawDomain[cursor++];
    if (token === '&') {
      const left = parseOne();
      const right = parseOne();
      return { kind: 'and', left, right };
    }
    if (token === '|') {
      const left = parseOne();
      const right = parseOne();
      return { kind: 'or', left, right };
    }
    if (token === '!') {
      const inner = parseOne();
      return { kind: 'not', inner };
    }
    if (isLeaf(token)) {
      const [field, op, value] = token;
      const rootField = field.split('.')[0];
      if (FORBIDDEN_FIELDS.has(rootField) || !/^[a-zA-Z0-9_.]+$/.test(field)) {
        throw new Error(`Unsafe domain field: "${field}".`);
      }
      if (allowedFields && !allowedFields.has(rootField)) {
        throw new Error(`Unknown domain field: "${field}".`);
      }
      if (!ALLOWED_OPERATORS.has(op)) {
        throw new Error(`Unsupported domain operator: "${String(op)}".`);
      }
      return { kind: 'leaf', field, op, value };
    }
    throw new Error('Malformed domain token: expected combinator or [field, op, value] tuple.');
  };

  const parts: AstNode[] = [];
  while (cursor < rawDomain.length) {
    parts.push(parseOne());
  }

  return parts.reduce((acc, next) => ({ kind: 'and', left: acc, right: next }));
}

function resolveTokenValue(raw: unknown, env?: CraftEnv): unknown {
  if (!env || typeof raw !== 'string') return raw;
  if (raw === '$uid') return env.uid;
  if (raw === '$companyId') return env.companyId;
  if (raw === '$allowedCompanyIds') return [...env.allowedCompanyIds];
  if (raw === '$userLogin') return env.userLogin;
  return raw;
}

function readFieldValue(record: Record<string, unknown>, fieldPath: string): unknown {
  const parts = fieldPath.split('.');
  let current: unknown = record;
  for (const part of parts) {
    if (current === null || current === undefined || typeof current !== 'object') {
      return undefined;
    }
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

function evalLeaf(
  record: Record<string, unknown>,
  field: string,
  op: DomainOperator,
  rawExpected: unknown,
  env?: CraftEnv,
): boolean {
  const actual = readFieldValue(record, field);
  const expected = resolveTokenValue(rawExpected, env);

  if (Array.isArray(actual)) {
    const expectedList = Array.isArray(expected) ? expected : [expected];
    switch (op) {
      case '=':
        return Array.isArray(expected)
          ? expected.every((item) => actual.includes(item)) && actual.length === expected.length
          : actual.includes(expected);
      case '!=':
        return !actual.includes(expected);
      case 'in':
        return expectedList.some((item) => actual.includes(item));
      case 'not in':
        return !expectedList.some((item) => actual.includes(item));
      case 'like':
        return actual.some((item) => String(item).includes(String(expected ?? '')));
      case 'ilike':
        return actual.some((item) =>
          String(item).toLowerCase().includes(String(expected ?? '').toLowerCase()),
        );
      default:
        return false;
    }
  }

  switch (op) {
    case '=':
      return actual === expected;
    case '!=':
      return actual !== expected;
    case '>':
      return Number(actual) > Number(expected) || String(actual ?? '') > String(expected ?? '');
    case '>=':
      return Number(actual) >= Number(expected) || String(actual ?? '') >= String(expected ?? '');
    case '<':
      return Number(actual) < Number(expected) || String(actual ?? '') < String(expected ?? '');
    case '<=':
      return Number(actual) <= Number(expected) || String(actual ?? '') <= String(expected ?? '');
    case 'in': {
      const list = Array.isArray(expected) ? expected : [expected];
      return list.includes(actual);
    }
    case 'not in': {
      const list = Array.isArray(expected) ? expected : [expected];
      return !list.includes(actual);
    }
    case 'like':
      return String(actual ?? '').includes(String(expected ?? ''));
    case 'ilike':
      return String(actual ?? '').toLowerCase().includes(String(expected ?? '').toLowerCase());
    case 'child_of':
      return actual === expected;
    default:
      return false;
  }
}

function evaluateAst(
  ast: AstNode,
  record: Record<string, unknown>,
  env?: CraftEnv,
): boolean {
  switch (ast.kind) {
    case 'and':
      return evaluateAst(ast.left, record, env) && evaluateAst(ast.right, record, env);
    case 'or':
      return evaluateAst(ast.left, record, env) || evaluateAst(ast.right, record, env);
    case 'not':
      return !evaluateAst(ast.inner, record, env);
    case 'leaf':
      return evalLeaf(record, ast.field, ast.op, ast.value, env);
  }
}

export function createDomainMatcher(
  rawDomain: unknown[],
  options: { allowedFields?: Set<string>; env?: CraftEnv } = {},
): (record: Record<string, unknown>) => boolean {
  const ast = parseDomainAst(rawDomain, options.allowedFields);
  if (!ast) return () => true;
  return (record) => evaluateAst(ast, record, options.env);
}

export function matchesDomain(
  record: Record<string, unknown>,
  rawDomain: unknown[],
  options: { allowedFields?: Set<string>; env?: CraftEnv } = {},
): boolean {
  return createDomainMatcher(rawDomain, options)(record);
}
