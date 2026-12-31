import ts from 'typescript';
import {
  checkStat,
  DEFAULT_RULES,
  type DeepReadonly,
  ELEMENTS,
  readStat,
  type Rules,
  TUNABLES,
  type Tuning,
  withStats,
} from '../src/sim';

/** File names and their contents. */
export type Sources = Record<string, string>;

/** Reads an export of testing mode. Throws, and names every problem, if any value is wrong. */
export function parseTuning(json: string): Tuning {
  const parsed: unknown = JSON.parse(json);
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('The file must contain an object, such as { "units.melee.health": 120 }.');
  }
  const problems = Object.entries(parsed).flatMap(([path, value]) => {
    const problem = checkStat(path, value);
    return problem === null ? [] : [`${path}: ${JSON.stringify(value)}. ${problem}.`];
  });
  if (problems.length > 0) throw new Error(problems.join('\n'));
  return parsed as Tuning;
}

/** Writes these values into the source of the data files. Everything else stays as it is. */
export function applyToSources(
  sources: Readonly<Sources>,
  tuning: Readonly<Tuning>,
  current: DeepReadonly<Rules> = DEFAULT_RULES,
): Sources {
  const files = Object.entries(sources).map(([name, text]) => ({
    name,
    file: ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true),
    edits: new Map<ts.Expression, string>(),
  }));
  const constants = new Map<string, Found>();
  for (const { file, edits } of files) {
    for (const statement of file.statements) {
      if (!ts.isVariableStatement(statement)) continue;
      for (const { name, initializer } of statement.declarationList.declarations) {
        if (ts.isIdentifier(name) && initializer) {
          constants.set(name.text, { node: initializer, edits });
        }
      }
    }
  }

  const wanted = withStats(current, tuning);
  for (const path of Object.keys(tuning)) {
    if (readStat(current, path) === readStat(wanted, path)) continue;
    const keys = path.split('.');
    const { node, edits } = find(keys, constants, path);
    if (ts.isNumericLiteral(node)) edits.set(node, formatNumber(readStat(wanted, path)));
    // An amount of each element, written as `recipe(...)` or `eachElement(...)`.
    else edits.set(node, formatElements(keys.slice(0, -1).join('.'), wanted));
  }
  return Object.fromEntries(files.map(({ name, file, edits }) => [name, rewrite(file, edits)]));
}

interface Found {
  node: ts.Expression;
  /** The changes to the file it is in. */
  edits: Map<ts.Expression, string>;
}

/** Follows a path from the rules to a number, or to the call that makes amounts of elements. */
function find(keys: readonly string[], constants: Map<string, Found>, path: string): Found {
  const resolve = (found: Found): Found => {
    const target = ts.isIdentifier(found.node) ? constants.get(found.node.text) : undefined;
    return target === undefined ? found : resolve(target);
  };
  const start = constants.get('DEFAULT_RULES');
  if (start === undefined) throw new Error('DEFAULT_RULES is missing from the data files.');
  let found = resolve(start);
  for (const [i, key] of keys.entries()) {
    const { node, edits } = found;
    if (ts.isCallExpression(node) && i === keys.length - 1) return found;
    let child: ts.Expression | undefined;
    if (ts.isArrayLiteralExpression(node)) child = node.elements[Number(key)];
    if (ts.isObjectLiteralExpression(node)) {
      const property = node.properties.find(
        (member) => member.name !== undefined && member.name.getText() === key,
      );
      if (property && ts.isPropertyAssignment(property)) child = property.initializer;
    }
    if (child === undefined) throw new Error(`Could not find ${path} in the data files.`);
    found = resolve({ node: child, edits });
  }
  if (!ts.isNumericLiteral(found.node)) {
    throw new Error(`${path} is not written as a plain number in the data files.`);
  }
  return found;
}

function formatNumber(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+$)/g, '_');
}

function formatElements(path: string, rules: DeepReadonly<Rules>): string {
  const amounts = ELEMENTS.map(
    (element) => [element, readStat(rules, `${path}.${element}`)] as const,
  );
  const first = amounts[0]?.[1] ?? 0;
  if (amounts.every(([, amount]) => amount === first)) {
    return `eachElement(() => ${formatNumber(first)})`;
  }
  const used = amounts.filter(([, amount]) => amount !== 0);
  return `recipe({ ${used.map(([name, amount]) => `${name}: ${formatNumber(amount)}`).join(', ')} })`;
}

function rewrite(file: ts.SourceFile, edits: ReadonlyMap<ts.Expression, string>): string {
  if (edits.size === 0) return file.text;
  // From the end, so that earlier positions stay right.
  const text = [...edits]
    .sort(([a], [b]) => b.getStart() - a.getStart())
    .reduce(
      (result, [node, replacement]) =>
        result.slice(0, node.getStart()) + replacement + result.slice(node.getEnd()),
      file.text,
    );
  return fixImport(text);
}

/** Makes the import from `elements.ts` match which of its two helpers the file now uses. */
function fixImport(text: string): string {
  const line = /import \{([^}]*)\} from '\.\/elements';/;
  const match = line.exec(text);
  if (match?.[1] === undefined) return text;
  const rest = text.replace(line, '');
  const imported = match[1].split(',').map((name) => name.trim());
  const isUsed = (name: string) => rest.includes(`${name}(`);
  const helpers = ['eachElement', 'recipe'];
  const names = [
    ...imported.filter((name) => name !== '' && (!helpers.includes(name) || isUsed(name))),
    ...helpers.filter((name) => !imported.includes(name) && isUsed(name)),
  ];
  return text.replace(line, `import { ${names.join(', ')} } from './elements';`);
}

/** Values that did not arrive in these rules. */
export function mismatches(
  rules: DeepReadonly<Rules>,
  tuning: Readonly<Tuning>,
  before: DeepReadonly<Rules> = DEFAULT_RULES,
): string[] {
  const wanted = withStats(before, tuning);
  return TUNABLES.map(({ path }) => path).filter(
    (path) => readStat(rules, path) !== readStat(wanted, path),
  );
}
