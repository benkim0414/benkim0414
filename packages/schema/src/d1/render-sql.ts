import type { SqlStatement, SqlValue } from './mappers/types.ts';

const renderNumber = (value: number): string => {
  if (!Number.isFinite(value)) {
    throw new Error(`Cannot render a non-finite number as SQL: ${value}.`);
  }

  return String(value);
};

export function renderSqlValue(value: SqlValue): string {
  if (value === null) {
    return 'NULL';
  }

  if (typeof value === 'number') {
    return renderNumber(value);
  }

  if (typeof value === 'string') {
    return `'${value.replace(/'/g, "''")}'`;
  }

  throw new Error(`Cannot render SQL value: ${String(value)}.`);
}

export function renderSqlStatement(statement: SqlStatement): string {
  const { sql, params } = statement;
  let rendered = '';
  let paramIndex = 0;
  let inString = false;

  for (let index = 0; index < sql.length; index += 1) {
    const character = sql[index];

    if (character === "'") {
      rendered += character;

      if (inString && sql[index + 1] === "'") {
        rendered += "'";
        index += 1;
      } else {
        inString = !inString;
      }
      continue;
    }

    if (character === '?' && !inString) {
      if (paramIndex >= params.length) {
        throw new Error(
          `SQL statement has more placeholders than parameters: ${sql}`,
        );
      }

      rendered += renderSqlValue(params[paramIndex]);
      paramIndex += 1;
      continue;
    }

    rendered += character;
  }

  if (paramIndex !== params.length) {
    throw new Error(
      `SQL statement has ${paramIndex} placeholders but ${params.length} parameters: ${sql}`,
    );
  }

  return rendered;
}

export function renderSqlStatements(
  statements: readonly SqlStatement[],
): string[] {
  return statements.map((statement) => renderSqlStatement(statement));
}

export function renderSqlScript(statements: readonly SqlStatement[]): string {
  if (statements.length === 0) {
    return '';
  }

  return `${renderSqlStatements(statements).join(';\n')};\n`;
}
