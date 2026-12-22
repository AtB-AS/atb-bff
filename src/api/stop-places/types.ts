/*
 *  This is the return type from the reachable endpoint from the distances API
 *  The keys are stop place IDs and the values are distances. The distance is
 *  an abstract distance (not necessarily geographical distance), used to calculate
 *  prices at Entur.
 */
export type DistancesResult = Record<string, number>;

/*
 *  This is the return type from the neighbour distances endpoint from the
 *  distances API. It only contains distances defined for the pair itself, not
 *  distances calculated via other stop places.
 */
export type NeighbourDistanceResult = {
  versions: {
    distance: number;
    validityPeriod: {from: Date; to?: Date | null};
  }[];
};

export type DefinedDistance = {
  isDefined: boolean;
  distance?: number;
};
