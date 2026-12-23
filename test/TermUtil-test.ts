import type * as RDF from '@rdfjs/types';
import { DataFactory, Literal } from 'rdf-data-factory';
import * as TermUtil from '../index';

const FACTORY = new DataFactory();

describe('TermUtil', () => {
  describe('#termToString', () => {
    it('should transform a falsy value', async() => {
      expect(TermUtil.termToString(null)).toBeFalsy();
      expect(TermUtil.termToString(undefined)).toBeFalsy();
    });

    it('should transform a named node', async() => {
      expect(TermUtil.termToString(FACTORY.namedNode('http://example.org'))).toBe('http://example.org');
    });

    it('should transform a blank node', async() => {
      expect(TermUtil.termToString(FACTORY.blankNode('b1'))).toBe('_:b1');
    });

    it('should transform a variable', async() => {
      expect(TermUtil.termToString(FACTORY.variable('v1'))).toBe('?v1');
    });

    it('should transform the default graph', async() => {
      expect(TermUtil.termToString(FACTORY.defaultGraph())).toBe('');
    });

    it('should transform a literal', async() => {
      expect(TermUtil.termToString(FACTORY.literal('abc'))).toBe('"abc"');
    });

    it('should transform a literal with a language', async() => {
      expect(TermUtil.termToString(FACTORY.literal('abc', 'en'))).toBe('"abc"@en');
    });

    it('should transform a literal with a language and direction', async() => {
      expect(TermUtil.termToString(FACTORY.literal('abc', { language: 'en', direction: 'ltr' })))
        .toBe('"abc"@en--ltr');
    });

    it('should transform a literal with a datatype', async() => {
      expect(TermUtil.termToString(FACTORY.literal('abc', FACTORY.namedNode('http://ex')))).toBe('"abc"^^http://ex');
    });

    it('should transform a quad with non-default graph', async() => {
      expect(TermUtil.termToString(FACTORY.quad(
        FACTORY.namedNode('ex:s'),
        FACTORY.namedNode('ex:p'),
        FACTORY.namedNode('ex:o'),
        FACTORY.namedNode('ex:g'),
      ))).toBe('<<ex:s ex:p ex:o ex:g>>');
    });

    it('should transform a quad with default graph', async() => {
      expect(TermUtil.termToString(FACTORY.quad(
        FACTORY.namedNode('ex:s'),
        FACTORY.namedNode('ex:p'),
        FACTORY.namedNode('ex:o'),
      ))).toBe('<<ex:s ex:p ex:o>>');
    });

    it('should transform a nested quad', async() => {
      expect(TermUtil.termToString(FACTORY.quad(
        FACTORY.quad(
          FACTORY.namedNode('ex:s'),
          FACTORY.namedNode('ex:p'),
          FACTORY.namedNode('ex:o'),
        ),
        FACTORY.namedNode('ex:p'),
        FACTORY.namedNode('ex:o'),
      ))).toBe('<<<<ex:s ex:p ex:o>> ex:p ex:o>>');
    });

    it('should be usable within a map operation on generic term types', async() => {
      const terms: RDF.Term[] = [ FACTORY.namedNode('http://example.org/a'), FACTORY.namedNode('http://example.org/b') ];
      const stringTerms: string[] = terms.map(TermUtil.termToString);
      expect(stringTerms).toEqual([ 'http://example.org/a', 'http://example.org/b' ]);
    });

    it('should be usable within a map operation on specific term types', async() => {
      const terms: RDF.NamedNode[] = [ FACTORY.namedNode('http://example.org/a'), FACTORY.namedNode('http://example.org/b') ];
      const stringTerms: string[] = terms.map(TermUtil.termToString);
      expect(stringTerms).toEqual([ 'http://example.org/a', 'http://example.org/b' ]);
    });

    it('should be usable within a map operation on null', async() => {
      const terms: null[] = [ null, null ];
      const stringTerms: undefined[] = terms.map(TermUtil.termToString);
      expect(stringTerms).toEqual([ undefined, undefined ]);
    });

    it('should be usable within a map operation on undefined', async() => {
      const terms: undefined[] = [ undefined, undefined ];
      const stringTerms: undefined[] = terms.map(TermUtil.termToString);
      expect(stringTerms).toEqual([ undefined, undefined ]);
    });

    it('should be usable within a map operation on null and undefined', async() => {
      const terms: (null | undefined)[] = [ null, undefined ];
      const stringTerms: undefined[] = terms.map(TermUtil.termToString);
      expect(stringTerms).toEqual([ undefined, undefined ]);
    });

    it('should be usable within a map operation on terms and undefined', async() => {
      const terms: (RDF.NamedNode | undefined)[] = [ FACTORY.namedNode('http://example.org/a'), undefined ];
      const stringTerms: (string | undefined)[] = terms.map(TermUtil.termToString);
      expect(stringTerms).toEqual([ 'http://example.org/a', undefined ]);
    });
  });

  describe('#getLiteralValue', () => {
    it('should error on invalid literals', async() => {
      expect(() => TermUtil.getLiteralValue('"abc')).toThrow('"abc is not a literal');
    });
  });

  describe('#getLiteralType', () => {
    it('should error on invalid literal types', async() => {
      expect(() => TermUtil.getLiteralType('"abc"h')).toThrow('"abc"h is not a literal');
    });
  });

  describe('#getLiteralLanguage', () => {
    it('should error on invalid languages', async() => {
      expect(() => TermUtil.getLiteralLanguage('"abc"@')).toThrow('"abc"@ is not a literal');
    });
  });

  describe('#getLiteralDirection', () => {
    it('should error on invalid directions', async() => {
      expect(() => TermUtil.getLiteralDirection('"abc"@en--bla'))
        .toThrow('"abc"@en--bla is not a literal with a valid direction');
    });
  });

  describe('#stringToTerm', () => {
    it('should transform an empty string to default graph', async() => {
      expect(TermUtil.stringToTerm('')).toEqual(FACTORY.defaultGraph());
    });

    it('should transform a blank node', async() => {
      expect(TermUtil.stringToTerm('_:b1')).toEqual(FACTORY.blankNode('b1'));
    });

    it('should transform a variable', async() => {
      expect(TermUtil.stringToTerm('?v1')).toEqual(FACTORY.variable('v1'));
    });

    it('should transform a literal', async() => {
      expect(TermUtil.stringToTerm('"abc"').equals(FACTORY.literal('abc'))).toBeTruthy();
    });

    it('should transform a literal with a datatype', async() => {
      expect(TermUtil.stringToTerm('"abc"^^http://blabla')
        .equals(FACTORY.literal('abc', FACTORY.namedNode('http://blabla')))).toBeTruthy();
    });

    it('should transform a literal with a datatype incorrectly', async() => {
      expect(TermUtil.stringToTerm('"abc"^^http://blabla')
        .equals(FACTORY.literal('abc'))).toBeFalsy();
    });

    it('should transform a literal with a language', async() => {
      expect(TermUtil.stringToTerm('"abc"@en').equals(FACTORY.literal('abc', 'en'))).toBeTruthy();
    });

    it('should transform a literal with a language incorrectly', async() => {
      expect(TermUtil.stringToTerm('"abc"@en').equals(FACTORY.literal('abc'))).toBeFalsy();
    });

    it('should transform a literal with a language and direction', async() => {
      expect(TermUtil.stringToTerm('"abc"@en--ltr')
        .equals(FACTORY.literal('abc', { language: 'en', direction: 'ltr' }))).toBeTruthy();
      expect(TermUtil.stringToTerm('"abc"@en-us--ltr')
        .equals(FACTORY.literal('abc', { language: 'en-us', direction: 'ltr' }))).toBeTruthy();
      expect(TermUtil.stringToTerm('"---"@en-us--ltr')
        .equals(FACTORY.literal('---', { language: 'en-us', direction: 'ltr' }))).toBeTruthy();
    });

    it('should transform a literal with a language and direction incorrectly', async() => {
      expect(TermUtil.stringToTerm('"abc"@en--ltr')
        .equals(FACTORY.literal('abc', { language: 'en', direction: 'rtl' }))).toBeFalsy();
      expect(TermUtil.stringToTerm('"abc"@en-us--ltr')
        .equals(FACTORY.literal('abc', { language: 'en-us', direction: 'rtl' }))).toBeFalsy();
    });

    it('should transform a default graph', async() => {
      expect(TermUtil.stringToTerm('')).toEqual(FACTORY.defaultGraph());
    });

    it('should transform a named node', async() => {
      expect(TermUtil.stringToTerm('http://example.org')).toEqual(FACTORY.namedNode('http://example.org'));
    });

    describe('with a custom data factory', () => {
      it('should transform an empty string to default graph', async() => {
        expect(TermUtil.stringToTerm('', FACTORY)).toEqual(FACTORY.defaultGraph());
      });

      it('should transform a blank node', async() => {
        expect(TermUtil.stringToTerm('_:b1', FACTORY)).toEqual(FACTORY.blankNode('b1'));
      });

      it('should transform a variable', async() => {
        expect(TermUtil.stringToTerm('?v1', FACTORY)).toEqual(FACTORY.variable('v1'));
      });

      it('should throw on transforming a variable when the factory has no variable method', async() => {
        const dataFactory: RDF.DataFactory = <any> {};
        expect(() => TermUtil.stringToTerm('?v1', dataFactory))
          .toThrow(new Error('Missing \'variable()\' method on the given DataFactory'));
      });

      it('should transform a literal', async() => {
        expect(TermUtil.stringToTerm('"abc"', FACTORY).equals(FACTORY.literal('abc'))).toBeTruthy();
      });

      it('should transform a literal with a datatype', async() => {
        const typedDataFactory: RDF.DataFactory<RDF.Quad> = FACTORY;

        expect(TermUtil.stringToTerm('"abc"^^http://blabla', typedDataFactory)
          .equals(FACTORY.literal('abc', FACTORY.namedNode('http://blabla')))).toBeTruthy();
      });

      it('should transform a literal with a datatype incorrectly', async() => {
        expect(TermUtil.stringToTerm('"abc"^^http://blabla', FACTORY)
          .equals(FACTORY.literal('abc'))).toBeFalsy();
      });

      it('should transform a literal with a language', async() => {
        expect(TermUtil.stringToTerm('"abc"@en', FACTORY).equals(FACTORY.literal('abc', 'en'))).toBeTruthy();
      });

      it('should transform a literal with a language incorrectly', async() => {
        expect(TermUtil.stringToTerm('"abc"@en', FACTORY).equals(FACTORY.literal('abc'))).toBeFalsy();
      });

      it('should transform a default graph', async() => {
        expect(TermUtil.stringToTerm('', FACTORY)).toEqual(FACTORY.defaultGraph());
      });

      it('should transform a named node', async() => {
        expect(TermUtil.stringToTerm('http://example.org', FACTORY))
          .toEqual(FACTORY.namedNode('http://example.org'));
      });

      it('should transform a quad with graph', async() => {
        expect(TermUtil.stringToTerm('<<ex:s ex:p ex:o ex:g>>', FACTORY))
          .toEqual(FACTORY.quad(
            FACTORY.namedNode('ex:s'),
            FACTORY.namedNode('ex:p'),
            FACTORY.namedNode('ex:o'),
            FACTORY.namedNode('ex:g'),
          ));
      });

      it('should transform a quad with default graph', async() => {
        expect(TermUtil.stringToTerm('<<ex:s ex:p ex:o>>', FACTORY))
          .toEqual(FACTORY.quad(
            FACTORY.namedNode('ex:s'),
            FACTORY.namedNode('ex:p'),
            FACTORY.namedNode('ex:o'),
          ));
      });

      it('should transform a nested quad', async() => {
        expect(TermUtil.stringToTerm('<<<<ex:s ex:p ex:o>> ex:p ex:o>>', FACTORY))
          .toEqual(FACTORY.quad(
            FACTORY.quad(
              FACTORY.namedNode('ex:s'),
              FACTORY.namedNode('ex:p'),
              FACTORY.namedNode('ex:o'),
            ),
            FACTORY.namedNode('ex:p'),
            FACTORY.namedNode('ex:o'),
          ));
      });

      it('should transform nested quads', async() => {
        expect(TermUtil.stringToTerm('<<<<ex:s ex:p ex:o>> ex:p <<ex:s ex:p ex:o>>>>', FACTORY))
          .toEqual(FACTORY.quad(
            FACTORY.quad(
              FACTORY.namedNode('ex:s'),
              FACTORY.namedNode('ex:p'),
              FACTORY.namedNode('ex:o'),
            ),
            FACTORY.namedNode('ex:p'),
            FACTORY.quad(
              FACTORY.namedNode('ex:s'),
              FACTORY.namedNode('ex:p'),
              FACTORY.namedNode('ex:o'),
            ),
          ));
      });

      it('should transform nested quads with literal', async() => {
        expect(TermUtil.stringToTerm('<<<<ex:s ex:p ex:o>> ex:p <<ex:s ex:p "s">>>>', FACTORY))
          .toEqual(FACTORY.quad(
            FACTORY.quad(
              FACTORY.namedNode('ex:s'),
              FACTORY.namedNode('ex:p'),
              FACTORY.namedNode('ex:o'),
            ),
            FACTORY.namedNode('ex:p'),
            FACTORY.quad(
              FACTORY.namedNode('ex:s'),
              FACTORY.namedNode('ex:p'),
              FACTORY.literal('s'),
            ),
          ));
      });

      it('should transform nested quads with escaped literal', async() => {
        expect(TermUtil.stringToTerm('<<<<ex:s ex:p ex:o>> ex:p <<ex:s ex:p "\\"s\\"">>>>', FACTORY))
          .toEqual(FACTORY.quad(
            FACTORY.quad(
              FACTORY.namedNode('ex:s'),
              FACTORY.namedNode('ex:p'),
              FACTORY.namedNode('ex:o'),
            ),
            FACTORY.namedNode('ex:p'),
            FACTORY.quad(
              FACTORY.namedNode('ex:s'),
              FACTORY.namedNode('ex:p'),
              FACTORY.literal('\\"s\\"'),
            ),
          ));
      });

      it('should transform nested quads with escaped literal with spaces', async() => {
        expect(TermUtil.stringToTerm('<<<<ex:s ex:p ex:o>> ex:p <<ex:s ex:p "\\"s\\"  \\\\">>>>', FACTORY))
          .toEqual(FACTORY.quad(
            FACTORY.quad(
              FACTORY.namedNode('ex:s'),
              FACTORY.namedNode('ex:p'),
              FACTORY.namedNode('ex:o'),
            ),
            FACTORY.namedNode('ex:p'),
            FACTORY.quad(
              FACTORY.namedNode('ex:s'),
              FACTORY.namedNode('ex:p'),
              FACTORY.literal('\\"s\\"  \\\\'),
            ),
          ));
      });

      it('should transform nested quads with a space between quote and quoted triple', async() => {
        expect(TermUtil.stringToTerm('<< <<ex:s ex:p ex:o>> ex:p <<ex:s ex:p ex:o>> >>', FACTORY))
          .toEqual(FACTORY.quad(
            FACTORY.quad(
              FACTORY.namedNode('ex:s'),
              FACTORY.namedNode('ex:p'),
              FACTORY.namedNode('ex:o'),
            ),
            FACTORY.namedNode('ex:p'),
            FACTORY.quad(
              FACTORY.namedNode('ex:s'),
              FACTORY.namedNode('ex:p'),
              FACTORY.namedNode('ex:o'),
            ),
          ));
      });

      it('should transform nested quads with a many spaces between quote and quoted triple', async() => {
        expect(TermUtil.stringToTerm('<< <<ex:s ex:p ex:o  >>   ex:p << ex:s ex:p ex:o>> >>', FACTORY))
          .toEqual(FACTORY.quad(
            FACTORY.quad(
              FACTORY.namedNode('ex:s'),
              FACTORY.namedNode('ex:p'),
              FACTORY.namedNode('ex:o'),
            ),
            FACTORY.namedNode('ex:p'),
            FACTORY.quad(
              FACTORY.namedNode('ex:s'),
              FACTORY.namedNode('ex:p'),
              FACTORY.namedNode('ex:o'),
            ),
          ));
      });

      it('should transform nested quads with many spaces and angle bracket named nodes', async() => {
        expect(TermUtil.stringToTerm('<< <<ex:s ex:p ex:o  >>   <p> << <s> ex:p ex:o>> >>', FACTORY))
          .toEqual(FACTORY.quad(
            FACTORY.quad(
              FACTORY.namedNode('ex:s'),
              FACTORY.namedNode('ex:p'),
              FACTORY.namedNode('ex:o'),
            ),
            FACTORY.namedNode('p'),
            FACTORY.quad(
              FACTORY.namedNode('s'),
              FACTORY.namedNode('ex:p'),
              FACTORY.namedNode('ex:o'),
            ),
          ));
      });

      it('should error on a quad with incorrect inner tags', async() => {
        expect(() => TermUtil.stringToTerm('<<<>>', FACTORY))
          .toThrow(new Error('Found opening tag without closing tag in <<<>>'));
      });

      it('should error on a quad with extra closing tag', async() => {
        expect(() => TermUtil.stringToTerm('<<>>>', FACTORY))
          .toThrow(new Error('Found closing tag without opening tag in <<>>>'));
      });

      it('should error on a quad with incorrect term count', async() => {
        expect(() => TermUtil.stringToTerm('<<a b>>', FACTORY))
          .toThrow(new Error('Nested quad syntax error <<a b>>'));
      });
    });
  });

  describe('#stringQuadToQuad', () => {
    it('should transform a string triple to a triple', async() => {
      expect(TermUtil.stringQuadToQuad({
        object: '"literal"',
        predicate: 'http://example.org/p',
        subject: 'http://example.org',
      }).equals(FACTORY.quad(
        FACTORY.namedNode('http://example.org'),
        FACTORY.namedNode('http://example.org/p'),
        FACTORY.literal('literal'),
      ))).toBeTruthy();
    });

    it('should transform a string quad to a quad', async() => {
      expect(TermUtil.stringQuadToQuad({
        graph: 'http://example.org/graph',
        object: '"literal"',
        predicate: 'http://example.org/p',
        subject: 'http://example.org',
      }).equals(FACTORY.quad(
        FACTORY.namedNode('http://example.org'),
        FACTORY.namedNode('http://example.org/p'),
        FACTORY.literal('literal'),
        FACTORY.namedNode('http://example.org/graph'),
      ))).toBeTruthy();
    });

    describe('with a custom data factory', () => {
      it('should transform a string triple to a triple', async() => {
        expect(TermUtil.stringQuadToQuad({
          object: '"literal"',
          predicate: 'http://example.org/p',
          subject: 'http://example.org',
        }, FACTORY).equals(FACTORY.quad(
          FACTORY.namedNode('http://example.org'),
          FACTORY.namedNode('http://example.org/p'),
          FACTORY.literal('literal'),
        ))).toBeTruthy();
      });

      it('should transform a string quad to a quad', async() => {
        expect(TermUtil.stringQuadToQuad({
          graph: 'http://example.org/graph',
          object: '"literal"',
          predicate: 'http://example.org/p',
          subject: 'http://example.org',
        }, FACTORY).equals(FACTORY.quad(
          FACTORY.namedNode('http://example.org'),
          FACTORY.namedNode('http://example.org/p'),
          FACTORY.literal('literal'),
          FACTORY.namedNode('http://example.org/graph'),
        ))).toBeTruthy();
      });
    });
  });

  describe('#quadToStringQuad', () => {
    it('should transform a triple to a string triple', async() => {
      expect(TermUtil.quadToStringQuad(FACTORY.quad(
        FACTORY.namedNode('http://example.org'),
        FACTORY.namedNode('http://example.org/p'),
        FACTORY.literal('literal'),
      ))).toEqual({
        graph: '',
        object: '"literal"',
        predicate: 'http://example.org/p',
        subject: 'http://example.org',
      });
    });

    it('should transform a quad to a string quad', async() => {
      expect(TermUtil.quadToStringQuad(FACTORY.quad(
        FACTORY.namedNode('http://example.org'),
        FACTORY.namedNode('http://example.org/p'),
        FACTORY.literal('literal'),
        FACTORY.namedNode('http://example.org/graph'),
      ))).toEqual({
        graph: 'http://example.org/graph',
        object: '"literal"',
        predicate: 'http://example.org/p',
        subject: 'http://example.org',
      });
    });
  });

  describe('unique keys', () => {
    const s = FACTORY.namedNode('s');
    const p = FACTORY.namedNode('p');
    // Every term differs from all others, but termToString or stringToTerm confuses many of them.
    const distinctTerms: [string, RDF.Term][] = [
      [ 'D', FACTORY.defaultGraph() ],
      [ 'N0:', FACTORY.namedNode('') ],
      [ 'N1:a', FACTORY.namedNode('a') ],
      [ 'N2:?a', FACTORY.namedNode('?a') ],
      [ 'N3:_:a', FACTORY.namedNode('_:a') ],
      [ 'N3:"a"', FACTORY.namedNode('"a"') ],
      [ 'V1:a', FACTORY.variable('a') ],
      [ 'B1:a', FACTORY.blankNode('a') ],
      [ 'S0:', FACTORY.literal('') ],
      [ 'S1:a', FACTORY.literal('a') ],
      [ 'S3:1:a', FACTORY.literal('1:a') ],
      [ 'S6:a"@en"', FACTORY.literal('a"@en"') ],
      [ 'T1:a1:b', FACTORY.literal('a', FACTORY.namedNode('b')) ],
      [ 'T1:a6:b--ltr', FACTORY.literal('a', FACTORY.namedNode('b--ltr')) ],
      [ 'T1:a6:b"^^cd', FACTORY.literal('a', FACTORY.namedNode('b"^^cd')) ],
      [ 'T5:a"^^b2:cd', FACTORY.literal('a"^^b', FACTORY.namedNode('cd')) ],
      [ `T1:a53:${Literal.RDF_LANGUAGE_STRING.value}`, FACTORY.literal('a', Literal.RDF_LANGUAGE_STRING) ],
      [ 'L1:a2:en0:', FACTORY.literal('a', 'en') ],
      [ 'L1:a2:EN0:', FACTORY.literal('a', 'EN') ],
      [ 'L1:a2:en3:ltr', FACTORY.literal('a', { language: 'en', direction: 'ltr' }) ],
      [ 'L1:a2:en3:rtl', FACTORY.literal('a', { language: 'en', direction: 'rtl' }) ],
      [ 'L1:a0:3:ltr', FACTORY.literal('a', { language: '', direction: 'ltr' }) ],
      [ 'L1:a0:3:rtl', FACTORY.literal('a', { language: '', direction: 'rtl' }) ],
      [ 'QN1:sN1:pN2:?aD', FACTORY.quad(s, p, FACTORY.namedNode('?a')) ],
      [ 'QN1:sN1:pV1:aD', FACTORY.quad(s, p, FACTORY.variable('a')) ],
      [ 'QN1:sN1:pV1:aN0:', FACTORY.quad(s, p, FACTORY.variable('a'), FACTORY.namedNode('')) ],
      [ 'QQN1:sN1:pS4:a> bDN1:pN1:sN1:s', FACTORY.quad(FACTORY.quad(s, p, FACTORY.literal('a> b')), p, s, s) ],
    ];

    describe('#termToUniqueKey', () => {
      it.each(distinctTerms)('should create %s', (key, term) => {
        expect(TermUtil.termToUniqueKey(term)).toBe(key);
      });

      it('should create equal keys for plain and xsd:string literals', () => {
        expect(TermUtil.termToUniqueKey(FACTORY.literal('a', Literal.XSD_STRING))).toBe('S1:a');
      });

      it('should create equal keys for language-tagged literals without and with an empty direction', () => {
        const literal = <RDF.Literal> { ...FACTORY.literal('a', 'en'), direction: undefined };
        expect(TermUtil.termToUniqueKey(literal)).toBe('L1:a2:en0:');
      });

      it.each([ 'Other', undefined ])('should throw for the unknown term type %s', (termType) => {
        expect(() => TermUtil.termToUniqueKey(<any> { termType })).toThrow(`Unknown term type ${termType}`);
      });
    });

    describe('#uniqueKeyToTerm', () => {
      it.each(distinctTerms)('should recreate the term of %s', (key, term) => {
        expect(TermUtil.uniqueKeyToTerm(key)).toEqual(term);
      });

      it('should use the given data factory for nested terms', () => {
        const dataFactory = new DataFactory();
        const namedNode = jest.spyOn(dataFactory, 'namedNode');
        TermUtil.uniqueKeyToTerm('QN1:sN1:pT1:a1:bD', dataFactory);
        expect(namedNode.mock.calls).toEqual([[ 's' ], [ 'p' ], [ 'b' ]]);
      });

      it('should support data factories without support for directions', () => {
        const dataFactory = new DataFactory();
        const literal = jest.spyOn(dataFactory, 'literal');
        TermUtil.uniqueKeyToTerm('L1:a2:en0:', dataFactory);
        expect(literal).toHaveBeenCalledWith('a', 'en');
      });

      it('should throw for a variable if the data factory does not support variables', () => {
        const dataFactory: RDF.DataFactory = <any> {};
        expect(() => TermUtil.uniqueKeyToTerm('V1:a', dataFactory))
          .toThrow(`Missing 'variable()' method on the given DataFactory`);
      });

      it.each([
        '',
        '-',
        'a',
        'DD',
        'N',
        'N:',
        'N1',
        'N2:a',
        'Na:a',
        'N-1:a',
        'QN1',
        'QN-5:',
        'QDDD',
        'QDDD-',
      ])('should throw for the invalid key \'%s\'', (key) => {
        expect(() => TermUtil.uniqueKeyToTerm(key)).toThrow(`${key} is not the unique key of a term`);
      });
    });

    describe('#termsToUniqueKey', () => {
      it.each<[string, (RDF.Term | undefined)[]]>([
        [ '', []],
        [ '-', [ undefined ]],
        [ '-N1:s', [ undefined, s ]],
        [ 'N1:s-', [ s, undefined ]],
        [ 'N1:sN1:p', [ s, p ]],
        [ 'N2:sp', [ FACTORY.namedNode('sp') ]],
        [ distinctTerms.map(([ key ]) => key).join(''), distinctTerms.map(([ , term ]) => term) ],
      ])('should create \'%s\'', (key, terms) => {
        expect(TermUtil.termsToUniqueKey(terms)).toBe(key);
      });
    });
  });
});
