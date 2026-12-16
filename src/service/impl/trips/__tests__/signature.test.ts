import {canonicalize, tripPatternSignature} from '../signature';

// Shared with journey's trip signature tests, so both sides agree on the
// canonical form and signature.
const tripPatternJson = String.raw`{"legs":[{"mode":"foot","distance":12.5,"situations":[],"line":null,"fromPlace":{"name":"Prinsens gate \"P1\" æøå","latitude":63.43,"longitude":10.39}}],"expectedStartTime":"2026-12-09T10:00:00+01:00","duration":600,"walkDistance":0.1,"tiny":1.5e-7,"huge":1e21,"ﬁ":1,"😀":2,"€":3}`;
const key = 'test-key';
const signature = '2vesoyi6fnyPpBWA-nkgBUjTD-PB6WbTWVnW_Vd7WZE';

describe('canonicalize', () => {
  it('sorts keys by UTF-16 code units and formats numbers as RFC 8785', () => {
    expect(canonicalize(JSON.parse(tripPatternJson))).toBe(
      String.raw`{"duration":600,"expectedStartTime":"2026-12-09T10:00:00+01:00","huge":1e+21,"legs":[{"distance":12.5,"fromPlace":{"latitude":63.43,"longitude":10.39,"name":"Prinsens gate \"P1\" æøå"},"line":null,"mode":"foot","situations":[]}],"tiny":1.5e-7,"walkDistance":0.1,"€":3,"😀":2,"ﬁ":1}`,
    );
  });
});

describe('tripPatternSignature', () => {
  it('signs the canonical form', () => {
    expect(tripPatternSignature(key, JSON.parse(tripPatternJson))).toBe(
      signature,
    );
  });

  it('ignores key order and undefined fields', () => {
    const {legs, ...rest} = JSON.parse(tripPatternJson);
    expect(tripPatternSignature(key, {...rest, legs, status: undefined})).toBe(
      signature,
    );
  });

  it('changes when the content changes', () => {
    const tripPattern = JSON.parse(tripPatternJson);
    tripPattern.legs[0].situations.push({id: 'fake'});
    expect(tripPatternSignature(key, tripPattern)).not.toBe(signature);
  });
});
