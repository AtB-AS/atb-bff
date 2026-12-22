import {ReqRefDefaults, Request} from '@hapi/hapi';
import stopPlacesService from '..';
import {getDefinedDistanceRequest} from '../../../../api/stop-places/schema';
import {get} from '../../../../utils/fetch-client';
import {getOrg} from '../../../../utils/get-org';
import {Org} from '../../../types';

jest.mock('../../../../utils/fetch-client');
jest.mock('../../../../utils/get-org');

const query = {
  fromStopPlaceId: 'NSR:StopPlace:51020',
  toStopPlaceId: 'NSR:StopPlace:47923',
};
const past = '2020-01-01T00:00:00Z';
const future = '2999-01-01T00:00:00Z';

const version = (distance: number, from: string, to?: string) => ({
  distance,
  isPricingPath: false,
  validityPeriod: {from, to},
});
const mockResponse = (body: object) => jest.mocked(get).mockResolvedValue(body);

const getDefinedDistance = () =>
  stopPlacesService().getDefinedDistance(query, {} as Request<ReqRefDefaults>);

describe('getDefinedDistance', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    jest.mocked(getOrg).mockReturnValue(Org.nfk);
  });

  it('returns the distance when it is defined', async () => {
    mockResponse({id: 'a', versions: [version(40, past)]});

    expect((await getDefinedDistance()).unwrap()).toEqual({
      isDefined: true,
      distance: 40,
    });
    expect(jest.mocked(get).mock.calls[0][0]).toBe(
      '/distance/neighbour-distances/NSR:StopPlace:51020/NSR:StopPlace:47923?organisationId=18',
    );
  });

  it('is not defined when Entur returns 404', async () => {
    mockResponse({status: 404});
    expect((await getDefinedDistance()).unwrap()).toEqual({isDefined: false});
  });

  it('uses the currently valid version', async () => {
    mockResponse({
      versions: [
        version(1, past, past),
        version(2, past, future),
        version(3, future),
      ],
    });
    expect((await getDefinedDistance()).unwrap().distance).toBe(2);
  });

  it('is not defined when no version is currently valid', async () => {
    mockResponse({versions: [version(1, past, past), version(3, future)]});
    expect((await getDefinedDistance()).unwrap()).toEqual({isDefined: false});
  });

  it.each([400, 429, 500, 503])(
    'returns an error on status %d',
    async (status) => {
      mockResponse({title: 'Error', status});
      expect((await getDefinedDistance()).isErr).toBe(true);
    },
  );

  it('returns an error on an unexpected response body', async () => {
    mockResponse({foo: 'bar'});
    expect((await getDefinedDistance()).isErr).toBe(true);
  });

  it('returns an error when the request fails', async () => {
    jest.mocked(get).mockRejectedValue(new Error('TIMEOUT'));
    expect((await getDefinedDistance()).isErr).toBe(true);
  });

  it('returns an error when the org is not set', async () => {
    jest.mocked(getOrg).mockReturnValue(undefined);
    expect((await getDefinedDistance()).isErr).toBe(true);
    expect(get).not.toHaveBeenCalled();
  });
});

describe('getDefinedDistanceRequest', () => {
  it.each(['', 'foo', 'NSR:Quay:1', 'NSR:StopPlace:1/../2'])(
    'rejects the stop place ID "%s"',
    (toStopPlaceId) => {
      expect(
        getDefinedDistanceRequest.query.validate({...query, toStopPlaceId})
          .error,
      ).toBeDefined();
    },
  );

  it('accepts valid stop place IDs', () => {
    expect(
      getDefinedDistanceRequest.query.validate(query).error,
    ).toBeUndefined();
  });
});
