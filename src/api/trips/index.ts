import Hapi from '@hapi/hapi';
import * as Boom from '@hapi/boom';
import {ITrips_v2} from '../../service/interface';
import {
  BookingTripsQueryParameters,
  BookingTripsQueryPayload,
  CompressedSingleTripQuery,
  NonTransitTripsQueryVariables,
  TripPattern,
  TripsQueryPayload,
  TripsQueryWithJourneyIds,
} from '../../types/trips';
import {parseTripQueryString} from '../../service/impl/trips/utils';
import {
  postEncodedSingleTripRequest,
  postSingleTripV3Request,
  postTripsRequest,
  postNonTransitTripsRequest,
  postBookingTripsRequest,
} from './schema';
import {
  TripsQuery,
  TripsQueryVariables,
} from '../../service/impl/trips/journey-gql/trip.graphql-gen';
import {signTripPattern, signTrips} from '../../service/impl/trips/signature';

const RETRY_LIMIT = 5;

export default (server: Hapi.Server) => (service: ITrips_v2) => {
  server.route({
    method: 'POST',
    path: '/bff/v2/trips',
    options: {
      tags: ['api', 'trips'],
      description: 'Get trips between stops',
      validate: postTripsRequest,
    },
    handler: async (request, h) => {
      const {via, ...payload} = request.payload as TripsQueryPayload;
      const query: TripsQueryVariables = {
        ...payload,
        via: via && [
          {
            visit: via.place
              ? {stopLocationIds: [via.place]}
              : {coordinate: via.coordinates},
          },
        ],
      };

      // Retry trip search until there is at least one trip pattern
      let retryCount = 0;
      let cursor = query.cursor;
      let result: TripsQuery | undefined = undefined;
      while (retryCount < RETRY_LIMIT) {
        result = (
          await service.getTrips({...query, cursor}, h.request)
        ).unwrap();

        if (result.trip.tripPatterns.length > 0) {
          break;
        }
        const retryCursor = query.arriveBy
          ? result.trip.previousPageCursor
          : result.trip.nextPageCursor;
        if (!retryCursor) {
          break;
        }

        retryCount++;
        cursor = retryCursor;
      }
      if (!result) {
        return Boom.internal('Trip search returned no result');
      }
      return signTrips(result);
    },
  });

  server.route({
    method: 'POST',
    path: '/bff/v2/trips/non-transit',
    options: {
      tags: ['api', 'trips'],
      description: 'Get non-transit trips between stops',
      validate: postNonTransitTripsRequest,
    },
    handler: async (request, h) => {
      const query = request.payload as unknown as NonTransitTripsQueryVariables;
      const result = await service.getNonTransitTrips(query, h.request);
      return result.unwrap().map(signTripPattern);
    },
  });

  server.route({
    method: 'POST',
    path: '/bff/v2/trips/booking',
    options: {
      tags: ['api', 'trips'],
      description: 'Get trips with availability information',
      validate: postBookingTripsRequest,
    },
    handler: async (request, h) => {
      const query = request.query as unknown as BookingTripsQueryParameters;
      const payload = request.payload as unknown as BookingTripsQueryPayload;
      const result = await service.getBookingTrips(query, payload, h.request);
      return result.unwrap();
    },
  });

  server.route({
    method: 'POST',
    path: '/bff/v2/singleTrip',
    options: {
      tags: ['api', 'singleTrip'],
      description: 'Get a single trip',
      validate: postEncodedSingleTripRequest,
    },
    handler: async (request, h) => {
      const queryString = request.payload as CompressedSingleTripQuery;
      const query: TripsQueryWithJourneyIds = parseTripQueryString(
        queryString.compressedQuery,
      );
      const result = await service.getSingleTrip(query, h.request);
      return result.unwrap();
    },
  });

  server.route({
    method: 'POST',
    path: '/bff/v3/singleTrip',
    options: {
      tags: ['api', 'singleTrip'],
      description: 'Refresh a single trip pattern',
      // only log the singleTrip-specific logging
      plugins: {logfmt: {payload: false}},
      validate: postSingleTripV3Request,
    },
    handler: async (request, h) => {
      const tripPattern = request.payload as TripPattern;
      const result = await service.refreshSingleTrip(tripPattern, h.request);
      return result.unwrap();
    },
  });
};
