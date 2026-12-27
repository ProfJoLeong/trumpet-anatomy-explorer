import { createInstrumentViewer } from './viewer/createInstrumentViewer.js';
import { trumpetManifest } from './instruments/trumpet/trumpetManifest.js';

// Mount the reusable Instrument Anatomy Viewer with the trumpet manifest.
// All trumpet geometry, parts, valve mechanics, and airflow live in the trumpet module.
createInstrumentViewer(document.getElementById('app'), trumpetManifest);
