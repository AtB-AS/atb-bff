# Changelog

## [3.24.0](https://github.com/AtB-AS/atb-bff/compare/v3.23.0...v3.24.0) (2026-12-23)


### Features

* add endpoint for defined distance between stop places ([#503](https://github.com/AtB-AS/atb-bff/issues/503)) ([5809b6f](https://github.com/AtB-AS/atb-bff/commit/5809b6f08771e59fb48deaa1bfb36670384f0027))

## [3.23.0](https://github.com/AtB-AS/atb-bff/compare/v3.22.0...v3.23.0) (2026-12-18)


### Features

* add HMAC signature to trip patterns ([#501](https://github.com/AtB-AS/atb-bff/issues/501)) ([d58d8b4](https://github.com/AtB-AS/atb-bff/commit/d58d8b46e208a7351446ea5c91d8ead00d06a7a1))
* add support for planner-web params in trip search ([#497](https://github.com/AtB-AS/atb-bff/issues/497)) ([6f264e1](https://github.com/AtB-AS/atb-bff/commit/6f264e19586db20515ef39b2afb28d6198c05454))


### Bug Fixes

* block partial trip offers ([#502](https://github.com/AtB-AS/atb-bff/issues/502)) ([3b6c169](https://github.com/AtB-AS/atb-bff/commit/3b6c16908794dfe0b4bd26c5a8dd82f257905e47))
* discard stale vehicle updates if we already have a newer one ([#498](https://github.com/AtB-AS/atb-bff/issues/498)) ([49f075e](https://github.com/AtB-AS/atb-bff/commit/49f075e4a8cb2ec84fddf5fcd5d1790dab6321cc))

## [3.22.0](https://github.com/AtB-AS/atb-bff/compare/v3.21.2...v3.22.0) (2026-11-13)


### Features

* support numTripPatterns in trips query ([#494](https://github.com/AtB-AS/atb-bff/issues/494)) ([e0798d7](https://github.com/AtB-AS/atb-bff/commit/e0798d7404a5c1dc681a15d10d1010d695a2432c))


### Bug Fixes

* handle unset maximumWaitTime and walk time on guaranteed interchanges ([#496](https://github.com/AtB-AS/atb-bff/issues/496)) ([7614ec0](https://github.com/AtB-AS/atb-bff/commit/7614ec08f83a9bbad9acd74ca559a15bcdb1c6e1))

## [3.21.2](https://github.com/AtB-AS/atb-bff/compare/v3.21.1...v3.21.2) (2026-11-10)


### Bug Fixes

* Add in-memory cache of stop places by mode ([#492](https://github.com/AtB-AS/atb-bff/issues/492)) ([27d89c3](https://github.com/AtB-AS/atb-bff/commit/27d89c3ce34e2817b1e98d717fb9e1f20b513e2d))

## [3.21.1](https://github.com/AtB-AS/atb-bff/compare/v3.21.0...v3.21.1) (2026-11-10)


### Bug Fixes

* Add autoping on websocket connection to clean up ghost clients ([#488](https://github.com/AtB-AS/atb-bff/issues/488)) ([513a7be](https://github.com/AtB-AS/atb-bff/commit/513a7be649303bf624fa9866137a4e04aacbc74c))
* Add warmup endpoint for BFF ([#490](https://github.com/AtB-AS/atb-bff/issues/490)) ([38bc06d](https://github.com/AtB-AS/atb-bff/commit/38bc06def938afb56289e180be8b12a57ae5f041))
* Make unique stop places filter more performant ([#491](https://github.com/AtB-AS/atb-bff/issues/491)) ([d6c654d](https://github.com/AtB-AS/atb-bff/commit/d6c654d0a1dbfb920f0b33aef1a905b78e2f5d9c))

## [3.21.0](https://github.com/AtB-AS/atb-bff/compare/v3.20.0...v3.21.0) (2026-10-13)


### Features

* expose TariffZones on intermediate quays ([#483](https://github.com/AtB-AS/atb-bff/issues/483)) ([8bbd1ec](https://github.com/AtB-AS/atb-bff/commit/8bbd1ec9c57de344779bf5334c1f33729b8786c0))


### Bug Fixes

* use previousPageCursor when retrying arriveBy requests ([#484](https://github.com/AtB-AS/atb-bff/issues/484)) ([3748285](https://github.com/AtB-AS/atb-bff/commit/37482856c64e7cbb336c7868e646b70cda565c42))
