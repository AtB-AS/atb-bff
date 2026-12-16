import {createHmac} from 'crypto';
import {TRIP_SIGNING_KEY} from '../../../config/env';
import {TripsQuery} from './journey-gql/trip.graphql-gen';

/**
 * Signs every trip pattern of a trip search with `signTripPattern`.
 */
export function signTrips(trips: TripsQuery): TripsQuery {
  return {
    ...trips,
    trip: {
      ...trips.trip,
      tripPatterns: trips.trip.tripPatterns.map(signTripPattern),
    },
  };
}

/**
 * Adds a `signature` field to a a trip pattern object. Clients must send the
 * pattern back unchanged for the signature to verify. Without a
 * SIGNING_KEY, the pattern is returned unsigned.
 */
export function signTripPattern<T extends object>(
  tripPattern: T,
): T & {signature?: string} {
  if (!TRIP_SIGNING_KEY) return tripPattern;
  return {
    ...tripPattern,
    signature: tripPatternSignature(TRIP_SIGNING_KEY, tripPattern),
  };
}

/**
 * HMAC-SHA256 of the trip pattern as canonical JSON (RFC 8785), base64url
 * encoded without padding.
 */
export function tripPatternSignature(key: string, tripPattern: object) {
  // Round trip through JSON to sign what the client receives. undefined values
  // are dropped and dates become strings.
  const json = JSON.parse(JSON.stringify(tripPattern));
  return createHmac('sha256', key)
    .update(canonicalize(json))
    .digest('base64url');
}

/**
 * Serializes a parsed JSON value as canonical JSON (RFC 8785). Converting it to
 * a consistent format allows us to create a signature that can be used to
 * verify that it has not been altered by a malicious client.
 */
export function canonicalize(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(canonicalize).join(',')}]`;
  }
  if (value !== null && typeof value === 'object') {
    const object = value as Record<string, unknown>;
    const members = Object.keys(object)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonicalize(object[key])}`);
    return `{${members.join(',')}}`;
  }
  return JSON.stringify(value);
}
