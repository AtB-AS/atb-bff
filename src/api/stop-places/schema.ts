import Joi from 'joi';
import {
  DefinedDistanceQuery,
  StopPlaceConnectionsQuery,
  StopPlaceParentQuery,
  StopPlacesByModeQuery,
} from '../../service/types';

export const getStopPlacesByModeRequest = {
  query: Joi.object<StopPlacesByModeQuery>({
    authorities: Joi.array().single().items(Joi.string()).required(),
    transportModes: Joi.array().single().items(Joi.string()).required(),
    transportSubmodes: Joi.array().single().items(Joi.string()),
  }),
};

export const getStopPlaceConnectionsRequest = {
  query: Joi.object<StopPlaceConnectionsQuery>({
    authorities: Joi.array().single().items(Joi.string()).required(),
    fromStopPlaceId: Joi.string().required(),
    transportModes: Joi.array().single().items(Joi.string()),
    transportSubmodes: Joi.array().single().items(Joi.string()),
  }),
};

const stopPlaceId = Joi.string().pattern(/^NSR:StopPlace:\d+$/);

export const getDefinedDistanceRequest = {
  query: Joi.object<DefinedDistanceQuery>({
    fromStopPlaceId: stopPlaceId.required(),
    toStopPlaceId: stopPlaceId.required(),
  }),
};

export const getStopPlaceParentRequest = {
  query: Joi.object<StopPlaceParentQuery>({
    id: Joi.string().required(),
  }),
};

export const getDistancesResult = Joi.object().pattern(
  Joi.string(),
  Joi.number(),
);

export const getNeighbourDistanceResult = Joi.object({
  versions: Joi.array()
    .items(
      Joi.object({
        distance: Joi.number().required(),
        validityPeriod: Joi.object({
          from: Joi.date().required(),
          to: Joi.date().allow(null),
        })
          .unknown()
          .required(),
      }).unknown(),
    )
    .required(),
}).unknown();
