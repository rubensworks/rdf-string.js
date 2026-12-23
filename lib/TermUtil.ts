import type * as RDF from '@rdfjs/types';
import { DataFactory, Literal } from 'rdf-data-factory';

const FACTORY = new DataFactory();
const XSD_STRING = Literal.XSD_STRING.value;

/**
 * Utility methods for converting between string-based RDF representations and RDFJS objects.
 *
 * RDF Terms are represented as follows:
 * * Blank nodes: '_:myBlankNode'
 * * Variables:   '?myVariable'
 * * Literals:    '"myString"', '"myLanguageString"@en-us', '"myLanguageString"@en-us--ltr', '"3"^^xsd:number'
 * * URIs:        'http://example.org'
 *
 * Quads/triples are represented as hashes with 'subject', 'predicate', 'object' and 'graph' (optional)
 * as keys, and string-based RDF terms as values.
 */

/**
 * Convert an RDFJS term to a string-based representation.
 * @param {RDF.Term} term An RDFJS term.
 * @return {string} A string-based term representation.
 */
export function termToString<T extends RDF.Term | undefined | null>(term: T): T extends RDF.Term ? string : undefined {
  // TODO: remove nasty any casts when this TS bug has been fixed: https://github.com/microsoft/TypeScript/issues/26933
  /* eslint-disable ts/no-unsafe-return */
  if (!term) {
    return <any> undefined;
  }
  switch (term.termType) {
    case 'NamedNode': return <any> term.value;
    case 'BlankNode': return <any> (`_:${term.value}`);
    case 'Literal': {
      const literalValue: RDF.Literal = term;
      return <any> (`"${literalValue.value}"${
      literalValue.datatype &&
      literalValue.datatype.value !== XSD_STRING &&
      literalValue.datatype.value !== 'http://www.w3.org/1999/02/22-rdf-syntax-ns#langString' &&
      literalValue.datatype.value !== 'http://www.w3.org/1999/02/22-rdf-syntax-ns#dirLangString' ?
        `^^${literalValue.datatype.value}` :
''
      }${literalValue.language ? `@${literalValue.language}` : ''
      }${literalValue.direction ? `--${literalValue.direction}` : ''}`);
    }
    case 'Quad': return <any> `<<${termToString(term.subject)} ${termToString(term.predicate)} ${termToString(term.object)}${term.graph.termType === 'DefaultGraph' ? '' : ` ${termToString(term.graph)}`}>>`;
    case 'Variable': return <any> (`?${term.value}`);
    case 'DefaultGraph': return <any> term.value;
  }
  /* eslint-enable ts/no-unsafe-return */
}

/**
 * Get the string value of a literal.
 * @param {string} literalValue An RDF literal enclosed by '"'.
 * @return {string} The literal value inside the '"'.
 */
export function getLiteralValue(literalValue: string): string {
  const match = /^"([^]*)"/u.exec(literalValue);
  if (!match) {
    throw new Error(`${literalValue} is not a literal`);
  }
  return match[1];
}

/**
 * Get the datatype of the given literal.
 * @param {string} literalValue An RDF literal.
 * @return {string} The datatype of the literal.
 */
export function getLiteralType(literalValue: string): string {
  const match = /^"[^]*"(?:\^\^([^"]+)|(@)[^"@]+)?$/u.exec(literalValue);
  if (!match) {
    throw new Error(`${literalValue} is not a literal`);
  }
  return match[1] || (match[2] ?
    'http://www.w3.org/1999/02/22-rdf-syntax-ns#langString' :
    XSD_STRING);
}

/**
 * Get the language of the given literal.
 * @param {string} literalValue An RDF literal.
 * @return {string} The language of the literal.
 */
export function getLiteralLanguage(literalValue: string): string {
  const match = /^"[^]*"(?:@([^"@]+)|\^\^[^"]+)?$/u.exec(literalValue);
  if (!match) {
    throw new Error(`${literalValue} is not a literal`);
  }
  if (match[1]) {
    let ret = match[1].toLowerCase();

    // Remove everything after --, since this indicates the base direction, which will be parsed later.
    const doubleDashPos = ret.indexOf('--');
    if (doubleDashPos >= 0) {
      ret = ret.slice(0, doubleDashPos);
    }

    return ret;
  }
  return '';
}

/**
 * Get the direction of the given literal.
 * @param {string} literalValue An RDF literal.
 * @return {string} The direction of the literal.
 */
export function getLiteralDirection(literalValue: string): 'ltr' | 'rtl' | '' {
  const doubleDashPos = literalValue.indexOf('--', literalValue.lastIndexOf('"'));
  if (doubleDashPos >= 0) {
    const direction = literalValue.slice(doubleDashPos + 2, literalValue.length);
    if (direction === 'ltr' || direction === 'rtl') {
      return direction;
    }
    throw new Error(`${literalValue} is not a literal with a valid direction`);
  }
  return '';
}

/**
 * Transform a string-based RDF term to an RDFJS term.
 * @param {string} value A string-based RDF-term.
 * @param {RDF.DataFactory} dataFactory An optional datafactory to create terms with.
 * @return {RDF.Term} An RDF-JS term.
 */
export function stringToTerm(value: string | undefined, dataFactory?: RDF.DataFactory<RDF.BaseQuad>): RDF.Term {
  dataFactory = dataFactory ?? FACTORY;
  if (!value || value.length === 0) {
    return dataFactory.defaultGraph();
  }
  switch (value[0]) {
    case '_': return dataFactory.blankNode(value.slice(2));
    case '?': return createVariable(value.slice(1), dataFactory);
    case '"': {
      const language: string = getLiteralLanguage(value);
      const direction = getLiteralDirection(value);
      const type: RDF.NamedNode = dataFactory.namedNode(getLiteralType(value));
      return dataFactory.literal(getLiteralValue(value), language ? { language, direction } : type);
    }
    case '<':
    default:
      if (value.startsWith('<') && value.length > 4 &&
        value[1] === '<' && value.at(-1) === '>' && value.at(-2) === '>') {
      // Iterate character-by-character to detect spaces that are *not* wrapped in <<>>
        const terms = value.slice(2, -2).trim();
        let stringTerms: string[] = [];
        let ignoreTags = 0;
        let lastIndex = 0;
        let inQuote = false;
        for (let i = 0; i < terms.length; i++) {
          const char = terms[i];
          if (char === '<') {
            ignoreTags++;
          }
          if (char === '>') {
            if (ignoreTags === 0) {
              throw new Error(`Found closing tag without opening tag in ${value}`);
            } else {
              ignoreTags--;
            }
          }
          if (char === '"') {
            let escaped = false;
            let j = i;
            while (j-- > 0 && terms[j] === '\\') {
              escaped = !escaped;
            }
            if (!escaped) {
            // We have reached an unescaped quote
              inQuote = !inQuote;
            }
          }
          if (char === ' ' && !inQuote && ignoreTags === 0) {
            stringTerms.push(terms.slice(lastIndex, i));

            while (terms[i + 1] === ' ') {
              i += 1;
            }

            lastIndex = i + 1;
          }
        }
        if (ignoreTags !== 0) {
          throw new Error(`Found opening tag without closing tag in ${value}`);
        }
        stringTerms.push(terms.slice(lastIndex, terms.length));

        // We require 3 or 4 components
        if (stringTerms.length !== 3 && stringTerms.length !== 4) {
          throw new Error(`Nested quad syntax error ${value}`);
        }

        stringTerms = stringTerms.map(term => term.startsWith('<') && !term.includes(' ') ? term.slice(1, -1) : term);

        return dataFactory.quad(
          stringToTerm(stringTerms[0]),
          stringToTerm(stringTerms[1]),
          stringToTerm(stringTerms[2]),
          stringTerms[3] ? stringToTerm(stringTerms[3]) : undefined,
        );
      }
      return dataFactory.namedNode(value);
  }
}

/**
 * Create a variable, or throw if the data factory does not support variables.
 * @param {string} name The variable name.
 * @param {RDF.DataFactory} dataFactory The datafactory to create the variable with.
 * @return {RDF.Variable} An RDFJS variable.
 */
function createVariable(name: string, dataFactory: RDF.DataFactory<RDF.BaseQuad>): RDF.Variable {
  if (!dataFactory.variable) {
    throw new Error(`Missing 'variable()' method on the given DataFactory`);
  }
  return dataFactory.variable(name);
}

/**
 * Convert an RDFJS quad to a string-based quad representation.
 * @param {Quad} q An RDFJS quad.
 * @return {IStringQuad} A hash with string-based quad terms.
 * @template TQ The type of quad, defaults to RDF.Quad.
 */
export function quadToStringQuad<TQ extends RDF.BaseQuad = RDF.Quad>(q: TQ): IStringQuad {
  return {
    subject: termToString(q.subject),
    predicate: termToString(q.predicate),
    object: termToString(q.object),
    graph: termToString(q.graph),
  };
}

/**
 * Convert a string-based quad representation to an RDFJS quad.
 * @param {IStringQuad} stringQuad A hash with string-based quad terms.
 * @param {RDF.DataFactory} dataFactory An optional datafactory to create terms with.
 * @return {Q} An RDFJS quad.
 * @template TQ The type of quad, defaults to RDF.Quad.
 */
export function stringQuadToQuad<TQ extends RDF.BaseQuad = RDF.Quad>(
  stringQuad: IStringQuad,
  dataFactory?: RDF.DataFactory<TQ>,
): TQ {
  dataFactory = <RDF.DataFactory<TQ>> dataFactory || FACTORY;
  return dataFactory.quad(
    stringToTerm(stringQuad.subject, dataFactory),
    stringToTerm(stringQuad.predicate, dataFactory),
    stringToTerm(stringQuad.object, dataFactory),
    stringToTerm(stringQuad.graph, dataFactory),
  );
}

/**
 * Convert an RDFJS term to a string that, unlike termToString, is equal only for equal terms.
 * Keys are self-delimiting, so concatenations of them are unique as well.
 * @param {RDF.Term} term An RDFJS term.
 * @return {string} A key from which uniqueKeyToTerm can recreate the term.
 */
export function termToUniqueKey(term: RDF.Term): string {
  // Wrapping the term in an array for termsToUniqueKey would be measurably slower.
  const stringBuilder: string[] = [];
  appendKeyParts(stringBuilder, term);
  return stringBuilder.join('');
}

/**
 * Convert a sequence of RDFJS terms to a string that is equal only for equal sequences.
 * @param {(RDF.Term | undefined)[]} terms RDFJS terms, where undefined represents a missing term.
 * @return {string} The concatenated keys of the terms, with `-` for each missing term.
 */
export function termsToUniqueKey(terms: (RDF.Term | undefined)[]): string {
  const stringBuilder: string[] = [];
  for (const term of terms) {
    if (term) {
      appendKeyParts(stringBuilder, term);
    } else {
      stringBuilder.push('-');
    }
  }
  // A single join creates a flat string, whereas concatenating would keep every value alive in memory.
  return stringBuilder.join('');
}

/**
 * Append the type tag and length-prefixed values of a term to a string builder.
 * @param {string[]} stringBuilder The string builder to append to.
 * @param {RDF.Term} term An RDFJS term.
 */
function appendKeyParts(stringBuilder: string[], term: RDF.Term): void {
  switch (term.termType) {
    case 'NamedNode':
      stringBuilder.push('N', prefixLength(term.value));
      break;
    case 'BlankNode':
      stringBuilder.push('B', prefixLength(term.value));
      break;
    case 'Variable':
      stringBuilder.push('V', prefixLength(term.value));
      break;
    case 'DefaultGraph':
      stringBuilder.push('D');
      break;
    case 'Literal':
      if (term.language || term.direction) {
        stringBuilder.push(
          'L',
          prefixLength(term.value),
          prefixLength(term.language),
          prefixLength(term.direction ?? ''),
        );
      } else if (term.datatype.value === XSD_STRING) {
        stringBuilder.push('S', prefixLength(term.value));
      } else {
        stringBuilder.push('T', prefixLength(term.value), prefixLength(term.datatype.value));
      }
      break;
    case 'Quad':
      stringBuilder.push('Q');
      appendKeyParts(stringBuilder, term.subject);
      appendKeyParts(stringBuilder, term.predicate);
      appendKeyParts(stringBuilder, term.object);
      appendKeyParts(stringBuilder, term.graph);
      break;
    default:
      throw new Error(`Unknown term type ${(<RDF.Term> term).termType}`);
  }
}

/**
 * Prefix a value with its length, so that it can be delimited without escaping.
 * @param {string} value Any string.
 * @return {string} The length-prefixed value.
 */
function prefixLength(value: string): string {
  return `${value.length}:${value}`;
}

/**
 * Transform a unique key to the RDFJS term it was created from.
 * @param {string} key A key created by termToUniqueKey.
 * @param {RDF.DataFactory} dataFactory An optional datafactory to create terms with.
 * @return {RDF.Term} An RDFJS term.
 */
export function uniqueKeyToTerm(key: string, dataFactory: RDF.DataFactory<RDF.BaseQuad> = FACTORY): RDF.Term {
  let position = 0;

  function readValue(): string {
    const colon = key.indexOf(':', position);
    const start = colon + 1;
    const end = start + Number(key.slice(position, colon));
    if (!(colon > position && end >= start && end <= key.length)) {
      throw new Error(`${key} is not the unique key of a term`);
    }
    position = end;
    return key.slice(start, end);
  }

  function readTerm(): RDF.Term {
    switch (key[position++]) {
      case 'N': return dataFactory.namedNode(readValue());
      case 'B': return dataFactory.blankNode(readValue());
      case 'V': return createVariable(readValue(), dataFactory);
      case 'D': return dataFactory.defaultGraph();
      case 'S': return dataFactory.literal(readValue());
      case 'T': return dataFactory.literal(readValue(), dataFactory.namedNode(readValue()));
      case 'L': {
        const [ value, language, direction ] = [ readValue(), readValue(), readValue() ];
        // Only pass a direction if there is one, as older data factories do not support it
        return dataFactory.literal(value, direction ? { language, direction: <'ltr' | 'rtl'> direction } : language);
      }
      case 'Q': return dataFactory.quad(readTerm(), readTerm(), readTerm(), readTerm());
      default: throw new Error(`${key} is not the unique key of a term`);
    }
  }

  const term = readTerm();
  if (position !== key.length) {
    throw new Error(`${key} is not the unique key of a term`);
  }
  return term;
}

export interface IStringQuad {
  subject: string;
  predicate: string;
  object: string;
  graph?: string;
}
