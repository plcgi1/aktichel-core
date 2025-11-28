# Actichel Core — Dev Scaffold

This adds a minimal React + Vite TypeScript scaffold, two screens (`Calendar` and `Trainings`) and stub services for trainings/intervals.

Quick start:

1. Install dependencies

```bash
npm install
```

2. Run dev server

```bash
npm run dev
```

Notes:
- Services are in `src/services/TrainingService.ts` and are in-memory stubs.
- UI uses Ant Design components; adjust styles and translations as needed.
- The `Start` actions are stubbed (console.log). Implement real timers/audio later.
 - Data persistence: stored in `localStorage` under key `actichel_data` with schema versioning.
 - You can export current data (JSON) and import JSON backups using the service API from the console:

```js
// in browser console
import trainingService from '/src/services/TrainingService'
// get export string
trainingService.exportData()
// import (replace data)
trainingService.importData(jsonString)
```

The `StorageRepository` in `src/services/StorageRepository.ts` handles migrations and import/export. Current storage schema version: 1.

Runner & Sound
 - `src/services/RunnerService.ts` contains a basic interval runner that emits events and plays short beeps using the WebAudio API.
 - API (example):

```js
import { runner } from '/src/services/RunnerService'
runner.on('start', (p) => console.log('started', p))
runner.on('intervalStart', (p) => console.log('interval start', p))
runner.on('tick', (p) => console.log('tick', p))
runner.on('finished', () => console.log('finished'))
runner.start(trainingObject)
```

Note: For now RunnerService plays simple beeps. Later we can map `interval.soundId` to actual sound files and play them instead.
