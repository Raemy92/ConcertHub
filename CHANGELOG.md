## [1.6.1](https://github.com/Raemy92/ConcertHub/compare/v1.6.0...v1.6.1) (2026-12-04)

### Bug Fixes

* **wrapped:** keep key figures on one line ([6376527](https://github.com/Raemy92/ConcertHub/commit/637652791a664eac1e3963d43e615e748833d93b))

# [1.6.0](https://github.com/Raemy92/ConcertHub/compare/v1.5.0...v1.6.0) (2026-12-04)

### Bug Fixes

* **deps:** resolve npm audit vulnerabilities ([6cd402b](https://github.com/Raemy92/ConcertHub/commit/6cd402b57873b1af0dcb8180c2cf980f8a3114f5))
* **deps:** update firebase-admin to v14 in functions ([982a4db](https://github.com/Raemy92/ConcertHub/commit/982a4dba5f6f81f279f8f17c7ec22729ae00708d))
* **deps:** update release tooling and patch glob in workbox-build ([d26d05b](https://github.com/Raemy92/ConcertHub/commit/d26d05bc6bee84f863172377207026817c1f2a3b))
* **layout:** align stats and settings width with concert list on desktop ([782e816](https://github.com/Raemy92/ConcertHub/commit/782e816cc6dde462f32f9d84747ba786a4624bc0))
* **runtime:** move cloud functions to nodejs24 and align node versions ([eb91f9a](https://github.com/Raemy92/ConcertHub/commit/eb91f9aa747d872c2c879d13c6699bc64f8d2d43))

### Features

* **wrapped:** add ConcertHub Wrapped yearly story ([dd16df6](https://github.com/Raemy92/ConcertHub/commit/dd16df6ea5f27ff008a4b33f317fb24577fbbd57))

# [1.5.0](https://github.com/Raemy92/ConcertHub/compare/v1.4.0...v1.5.0) (2026-07-04)


### Bug Fixes

* **carpool:** switch driver status in place to preserve tickets ([a76c608](https://github.com/Raemy92/ConcertHub/commit/a76c6086f68e757ca957676d5c5874a6e1ebebb3))


### Features

* **comments:** add per-concert comment threads ([a5b7f2c](https://github.com/Raemy92/ConcertHub/commit/a5b7f2c7f327530eefa06da1710407431d64c297))
* **concert:** buy tickets for others and track the buyer ([fcc6c24](https://github.com/Raemy92/ConcertHub/commit/fcc6c24e27640186e62dd1ec75ad879286818890))
* **stats:** add yearly statistics view ([33ccb71](https://github.com/Raemy92/ConcertHub/commit/33ccb7143fb768b1f571e333014f404a2e192492))

# [1.4.0](https://github.com/Raemy92/ConcertHub/compare/v1.3.0...v1.4.0) (2026-04-26)


### Bug Fixes

* **hosting:** use SPA rewrites instead of framework backend ([6e3d290](https://github.com/Raemy92/ConcertHub/commit/6e3d2909befad4dc0d4a9fb5e50e65b7ecbc4b87))
* **sw:** take over existing clients on update via skipWaiting and clients.claim ([5d32bac](https://github.com/Raemy92/ConcertHub/commit/5d32bac7d3b2eac98914e553aaa9afd84800e76e))


### Features

* **archive:** add archive view ([10e0181](https://github.com/Raemy92/ConcertHub/commit/10e0181317a298c11e84c9904e81be5ae21848ad))
* **concert:** add share button ([c75296b](https://github.com/Raemy92/ConcertHub/commit/c75296bccfd0e0b90e5a5d8b8fae53041c26e588))
* **navigation:** add navigation ([1cde87f](https://github.com/Raemy92/ConcertHub/commit/1cde87fa1908f59cfab839e3f46b4ad11a249114))
* **notifications:** add push notifications via FCM ([8026771](https://github.com/Raemy92/ConcertHub/commit/80267718ebf4a3d5deed93cbb65a421512ea3fe8))
* **ui:** redesign the whole app ([7a16e66](https://github.com/Raemy92/ConcertHub/commit/7a16e660fb0793109f1eec626dc5c530227090f4))

# [1.3.0](https://github.com/Raemy92/ConcertHub/compare/v1.2.0...v1.3.0) (2026-04-10)


### Bug Fixes

* **pwa:** various pwa improvements ([b7f0a14](https://github.com/Raemy92/ConcertHub/commit/b7f0a14be229d398620264af083727cd5570536c)), closes [#030712](https://github.com/Raemy92/ConcertHub/issues/030712)


### Features

* **concert-list:** add filters ([0adb099](https://github.com/Raemy92/ConcertHub/commit/0adb0996f6c1a8a92c688cebe64dca599ca68bc5))
* **concert:** unique url for concert-detail ([a9ba7e8](https://github.com/Raemy92/ConcertHub/commit/a9ba7e88c2fc8903dddbf5b204aff98032791df1))

# [1.2.0](https://github.com/Raemy92/ConcertHub/compare/v1.1.3...v1.2.0) (2026-03-22)


### Features

* **concert:** add ics calendar file download ([811533e](https://github.com/Raemy92/ConcertHub/commit/811533e018f6815d2465387e400575cfbfb8aabe)), closes [#5](https://github.com/Raemy92/ConcertHub/issues/5)

## [1.1.3](https://github.com/Raemy92/ConcertHub/compare/v1.1.2...v1.1.3) (2026-03-21)


### Bug Fixes

* **app:** qol improvements for mobile devices ([e3e3983](https://github.com/Raemy92/ConcertHub/commit/e3e39839f2605f2c992baed204aeaa5d0a444dd4))
* **concert-detail:** add horizontal scroll to tabs ([e832389](https://github.com/Raemy92/ConcertHub/commit/e8323892eee1e82f867767eefd65aa40bf16adda))
* **concert:** add archive concert confirm modal ([cbf1b6e](https://github.com/Raemy92/ConcertHub/commit/cbf1b6e75031f78deef5b760c76606c6318492d2))
* **concert:** add Enter key to tag inputs ([bd51c63](https://github.com/Raemy92/ConcertHub/commit/bd51c6341084d9a10cfa98fa29f639971f3d40a8))
* **concert:** change car seats input type ([767e085](https://github.com/Raemy92/ConcertHub/commit/767e085d9503ae63dcf407dc2e4126d7b5b00d86))
* **concert:** confirm leaving a concert ([bb994e0](https://github.com/Raemy92/ConcertHub/commit/bb994e000e1bc88dcc3d50d5891213297fded9dd))
* **concert:** make attending more userfriendly ([1f95777](https://github.com/Raemy92/ConcertHub/commit/1f9577780b3921b09a5d87e96ce094f1c4c9f8c8))

## [1.1.2](https://github.com/Raemy92/ConcertHub/compare/v1.1.1...v1.1.2) (2026-02-20)


### Bug Fixes

* **app:** add version number ([e33c321](https://github.com/Raemy92/ConcertHub/commit/e33c3213f4ac26b1df23e6773ebe9773124db780))
* **pwa:** repair broken pwa config and add caching ([65db0e0](https://github.com/Raemy92/ConcertHub/commit/65db0e09e9d095e3982f0fb99cafc4efb29242fe))

## [1.1.1](https://github.com/Raemy92/ConcertHub/compare/v1.1.0...v1.1.1) (2026-02-03)


### Bug Fixes

* **concert:** doors opening and event url ([c212315](https://github.com/Raemy92/ConcertHub/commit/c212315c1fdf1720f31d32e0b46132ababc563f9))

# [1.1.0](https://github.com/Raemy92/ConcertHub/compare/v1.0.1...v1.1.0) (2026-02-02)


### Bug Fixes

* **concert-detail:** car mgmt for drivers only ([21696e3](https://github.com/Raemy92/ConcertHub/commit/21696e37a883d5e1211173c6496d8e24c8246729))


### Features

* **concert-detail:** add ticket management ([83e33e3](https://github.com/Raemy92/ConcertHub/commit/83e33e3fd7e9c14355a67e76d0ea38cdc98e03d0))

## [1.0.1](https://github.com/Raemy92/ConcertHub/compare/v1.0.0...v1.0.1) (2026-02-01)


### Bug Fixes

* **participation:** show displayName not email ([9ef8865](https://github.com/Raemy92/ConcertHub/commit/9ef8865e645bf7a9390356a6629f246772482900))

# 1.0.0 (2026-02-01)


### Bug Fixes

* **ci:** disable husky for semantic-release ([5614bf2](https://github.com/Raemy92/ConcertHub/commit/5614bf2bb4d4ba4cbb2ca3ee0710e43dd44f4d03))
* **config:** basic config files ([b88c74f](https://github.com/Raemy92/ConcertHub/commit/b88c74f8ab37fed760c906e0a35f0513510e7d29))


### Features

* **app:** concert and participation management ([6186bab](https://github.com/Raemy92/ConcertHub/commit/6186bab2b480848f886a207dc96ad9b2f6d1b352))
* **auth:** create login and register pages ([e3cbaa8](https://github.com/Raemy92/ConcertHub/commit/e3cbaa8434056f187e3a5a0f99d6817bc421e143))
* **concert:** crud functions for concert ([49519f6](https://github.com/Raemy92/ConcertHub/commit/49519f650107d53f59c9341eeba07de89df1ba27))
