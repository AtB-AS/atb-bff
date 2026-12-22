import {ReqRefDefaults, Request} from '@hapi/hapi';
import {IStopPlacesService} from '../../interface';
import {journeyPlannerClient} from '../../../graphql/graphql-client';
import {Result} from '@badrap/result';
import {
  GetStopPlaceConnectionsDocument,
  GetStopPlaceConnectionsQuery,
  GetStopPlaceConnectionsQueryVariables,
} from './journey-gql/stop-place-connections.graphql-gen';
import {isDefined, uniqueStopPlacesById, orgToEnturOrgNoMap} from './utils';
import {APIError} from '../../../utils/api-error';
import {
  GetStopPlacesByModeDocument,
  GetStopPlacesByModeQuery,
  GetStopPlacesByModeQueryVariables,
} from './journey-gql/stop-places-mode.graphql-gen';
import {QuayFragment} from '../fragments/journey-gql/quays.graphql-gen';
import {JourneyPatternsFragment} from '../fragments/journey-gql/journey-pattern.graphql-gen';
import {
  TransportMode,
  TransportSubmode,
} from '../../../graphql/journey/journeyplanner-types_v3';
import {
  GetStopPlaceParentDocument,
  GetStopPlaceParentQuery,
  GetStopPlaceParentQueryVariables,
} from './journey-gql/stop-place-parent.graphql-gen';
import {StopPlaces, StopPlacesByModeQuery} from '../../types';
import {
  getDistancesResult,
  getNeighbourDistanceResult,
} from '../../../api/stop-places/schema';
import {
  DistancesResult,
  NeighbourDistanceResult,
} from '../../../api/stop-places/types';
import Joi from 'joi';
import {get} from '../../../utils/fetch-client';
import {getOrg} from '../../../utils/get-org';
import {CACHE_TTL_MS_SERVER_STOP_PLACES_MODE} from '../../../config/env';
import {createStopPlacesByModeCache} from './stop-places-by-mode-cache';

export default (): IStopPlacesService => {
  const stopPlacesByModeCache = createStopPlacesByModeCache({
    ttlMs: CACHE_TTL_MS_SERVER_STOP_PLACES_MODE,
    maxEntries: 100,
  });

  return {
    getStopPlacesByMode(query, request) {
      return stopPlacesByModeCache.getOrLoad(query, () =>
        fetchStopPlacesByMode(query, request),
      );
    },
    async getStopPlaceConnections(query, request) {
      const result = await journeyPlannerClient(request).query<
        GetStopPlaceConnectionsQuery,
        GetStopPlaceConnectionsQueryVariables
      >({
        query: GetStopPlaceConnectionsDocument,
        variables: {
          id: query.fromStopPlaceId,
        },
      });
      if (result.errors) {
        return Result.err(new APIError(result.errors));
      }
      if (!result.data.stopPlace?.quays) {
        return Result.ok([]);
      }
      const journeyPatternsWithMatchingAuthority = result.data.stopPlace.quays
        .flatMap((quay) => quay.journeyPatterns)
        .filter((jp) => filterAuthorities(jp, query.authorities))
        .filter((jp) =>
          filterTransportModes(
            {modes: query.transportModes, submodes: query.transportSubmodes},
            jp.line.transportMode,
            jp.line.transportSubmode,
          ),
        );

      const reachableQuays = journeyPatternsWithMatchingAuthority.flatMap(
        (jp) => getReachableQuays(jp.quays, query.fromStopPlaceId),
      );

      const reachableStopPlaces = reachableQuays.map((quay) => quay.stopPlace);

      const uniqueStopPlaces = uniqueStopPlacesById(
        reachableStopPlaces.filter(isDefined),
      );

      try {
        return Result.ok(uniqueStopPlaces ?? []);
      } catch (error) {
        return Result.err(new APIError(error));
      }
    },
    async getStopPlaceParent(query, request) {
      const result = await journeyPlannerClient(request).query<
        GetStopPlaceParentQuery,
        GetStopPlaceParentQueryVariables
      >({
        query: GetStopPlaceParentDocument,
        variables: {
          id: query.id,
        },
      });
      if (result.errors) {
        return Result.err(new APIError(result.errors));
      }
      const parentStopPlaceId = result.data.stopPlace?.parent?.id;

      // found parent stop ID
      if (parentStopPlaceId) {
        return Result.ok(parentStopPlaceId);
      }

      // sent ID is parent stop place
      if (result.data.stopPlace) {
        return Result.ok(result.data.stopPlace?.id);
      }

      return Result.err(new Error('Invalid stop place ID'));
    },

    async getStopPlaceDistances(query, request) {
      const org = getOrg();
      if (!org) {
        return Result.err(
          new APIError({
            statusCode: 500,
            message:
              'No ORG ID! This endpoint requires orgID environement variable to be set, but it was not. Please set ORG_ID and try again',
          }),
        );
      }
      const orgId = orgToEnturOrgNoMap[org];
      const distances = await get<DistancesResult>(
        `/distance/stop-place-distances/reachable/${query.fromStopPlaceId}?organisationId=${orgId}`,
        request,
      );
      const validationResult: Joi.ValidationResult<DistancesResult> =
        getDistancesResult.validate(distances);
      const error = validationResult.error;
      if (error) return Result.err(new APIError(error));

      const reachableStopPlaceIds = Object.keys(validationResult.value);

      const allStopPlaces = (
        await this.getStopPlacesByMode(
          {
            authorities: query.authorities,
            transportModes: query.transportModes ?? [],
            transportSubmodes: query.transportSubmodes ?? undefined,
          },
          request,
        )
      ).unwrap();

      const reachableStopPlaces: StopPlaces = reachableStopPlaceIds
        .map((spId) => allStopPlaces.find((asp) => asp.id === spId))
        .filter((sp) => sp?.id !== query.fromStopPlaceId) // Exclude the origin stop place from the results
        .filter(isDefined);

      return Result.ok(reachableStopPlaces);
    },

    async getDefinedDistance(query, request) {
      const org = getOrg();
      if (!org) {
        return Result.err(
          new APIError({message: 'ORG_ID must be set to look up distances'}),
        );
      }
      try {
        // Entur returns the same distance regardless of the direction
        const result = await get<NeighbourDistanceResult | {status: number}>(
          `/distance/neighbour-distances/${query.fromStopPlaceId}/${query.toStopPlaceId}?organisationId=${orgToEnturOrgNoMap[org]}`,
          request,
        );
        // Entur includes the HTTP status in the body of error responses. Other
        // errors than 404 fail the validation below.
        if ('status' in result && result.status === 404) {
          return Result.ok({isDefined: false});
        }

        const validationResult: Joi.ValidationResult<NeighbourDistanceResult> =
          getNeighbourDistanceResult.validate(result);
        if (validationResult.error) {
          return Result.err(new APIError(validationResult.error));
        }

        // Entur can store several distances for the same pair, each with its own
        // validity period ("versions"). Use the one that applies today.
        const now = new Date();
        const currentDistance = validationResult.value.versions.find(
          ({validityPeriod: {from, to}}) => from <= now && (!to || now < to),
        );
        return Result.ok(
          currentDistance
            ? {isDefined: true, distance: currentDistance.distance}
            : {isDefined: false},
        );
      } catch (error) {
        return Result.err(new APIError(error));
      }
    },
  };
};

function filterAuthorities(
  journeyPattern: JourneyPatternsFragment,
  authorities: string[],
) {
  return authorities.some(
    (authority) => journeyPattern.line.authority?.id === authority,
  );
}

function filterTransportModes(
  filter: {
    modes?: TransportMode[];
    submodes?: TransportSubmode[];
  },
  mode?: TransportMode,
  submode?: TransportSubmode,
) {
  const isOneOfModes = filter.modes
    ? filter.modes.some((m) => mode === m)
    : true;
  const isOneOfSubmodes = filter.submodes
    ? filter.submodes.some((sm) => submode === sm)
    : true;
  return isOneOfModes && isOneOfSubmodes;
}

function getReachableQuays(quays: QuayFragment[], fromStopPlaceId: string) {
  const index = quays.findIndex(
    (quay) => quay.stopPlace?.id === fromStopPlaceId,
  );
  const reachableQuaysOnLine = quays.slice(index + 1);
  const reachableQuaysOnLineWithoutFromStopPlace = reachableQuaysOnLine.filter(
    (quay) => quay.stopPlace?.id !== fromStopPlaceId,
  );
  return reachableQuaysOnLineWithoutFromStopPlace;
}

async function fetchStopPlacesByMode(
  query: StopPlacesByModeQuery,
  request: Request<ReqRefDefaults>,
): Promise<Result<StopPlaces, APIError>> {
  const result = await journeyPlannerClient(request).query<
    GetStopPlacesByModeQuery,
    GetStopPlacesByModeQueryVariables
  >({
    query: GetStopPlacesByModeDocument,
    variables: {
      authorities: query.authorities,
      transportModes: query.transportModes,
    },
  });

  if (result.errors) {
    return Result.err(new APIError(result.errors));
  }

  try {
    const uniqueStopPlaces = uniqueStopPlacesById(
      result.data.lines
        .filter((line) =>
          filterTransportModes(
            {submodes: query.transportSubmodes},
            undefined,
            line.transportSubmode,
          ),
        )
        .flatMap((line) => line.quays)
        .map((quay) => quay.stopPlace)
        .filter(isDefined),
    );
    return Result.ok(uniqueStopPlaces);
  } catch (error) {
    return Result.err(new APIError(error));
  }
}
